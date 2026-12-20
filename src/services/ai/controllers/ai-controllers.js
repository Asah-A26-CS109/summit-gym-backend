import { supabase } from "../../../config/db.js";
import InvariantError from "../../../exceptions/invariant-error.js";
import NotFoundError from "../../../exceptions/not-found-error.js";
import response from "../../../utils/response.js";

const VALID_AI_PACKAGES = new Set(["Gym", "Gym+Treadmill"]);
const AI_BATCH_SIZE = 100;

const getTodayWIB = () =>
    new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

const subtractDays = (isoDateStr, days) => {
    const date = new Date(`${isoDateStr}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - days);
    return date.toISOString().slice(0, 10);
};

const callAiService = async (endpoint, payload) => {
    const baseUrl = process.env.AI_SERVICE_URL?.replace(/\/+$/, "");
    const apiKey = process.env.AI_SERVICE_KEY;

    if (!baseUrl || !apiKey) {
        const err = new Error("Konfigurasi AI_SERVICE_URL atau AI_SERVICE_KEY belum diatur");
        err.statusCode = 503;
        throw err;
    }

    let res;
    try {
        res = await fetch(`${baseUrl}${endpoint}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-API-Key": apiKey,
            },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(30000),
        });
    } catch (networkErr) {
        const isTimeout =
            networkErr?.name === "TimeoutError" || networkErr?.name === "AbortError";
        const err = new Error(
            isTimeout
                ? "Layanan AI tidak merespons (timeout), silakan coba lagi"
                : "Layanan AI tidak dapat dijangkau"
        );
        err.statusCode = isTimeout ? 504 : 503;
        err.cause = networkErr;
        throw err;
    }

    const body = await res.json().catch(() => null);

    if (!res.ok) {
        const err = new Error(body?.message || `Layanan AI mengembalikan error (${res.status})`);
        err.statusCode = res.status;
        throw err;
    }

    return body;
};

export const getAllMemberPredictions = async (req, res, next) => {
    try {
        const tanggalAcuan = req.validated?.tanggal_acuan || getTodayWIB();
        const sixtyDaysAgo = subtractDays(tanggalAcuan, 60);
        const churnCutoffDate = subtractDays(tanggalAcuan, 7);

        // 0. Tandai otomatis label_churn = 1 untuk periode yang sudah lewat > 7 hari tanpa perpanjangan
        const { error: errChurnSync } = await supabase
            .from("riwayat_membership")
            .update({ label_churn: 1 })
            .is("label_churn", null)
            .lt("tanggal_akhir", churnCutoffDate);

        if (errChurnSync) return next(errChurnSync);

        // 1. Ambil seluruh membership beserta pengunjung & semua riwayat_membership-nya
        const { data: memberships, error: errMemberships } = await supabase
            .from("membership")
            .select(
                "id_membership, nomor_kartu, tanggal_daftar, pengunjung (nama_pengunjung), riwayat_membership (id_riwayat, tanggal_mulai, tanggal_akhir, paket (nama_paket))"
            )
            .order("id_membership", { ascending: true });

        if (errMemberships) return next(errMemberships);

        // 2. Ambil riwayat kunjungan 60 hari terakhir hingga tanggal_acuan
        const { data: visits, error: errVisits } = await supabase
            .from("kunjungan")
            .select("tanggal_kunjungan, riwayat_membership!inner (id_membership)")
            .gte("tanggal_kunjungan", sixtyDaysAgo)
            .lte("tanggal_kunjungan", tanggalAcuan);

        if (errVisits) return next(errVisits);

        const visitsByMember = new Map();
        for (const v of visits ?? []) {
            const memberId = v.riwayat_membership?.id_membership;
            if (!memberId || !v.tanggal_kunjungan) continue;
            if (!visitsByMember.has(memberId)) {
                visitsByMember.set(memberId, []);
            }
            visitsByMember.get(memberId).push(v.tanggal_kunjungan);
        }

        // 3. Susun payload sesuai kontrak POST /api/v1/predict-renewal-risk
        const memberMetaMap = new Map();
        const eligibleMembers = [];

        for (const m of memberships ?? []) {
            const riwayatList = [...(m.riwayat_membership ?? [])].sort((a, b) =>
                String(b.tanggal_akhir ?? "").localeCompare(String(a.tanggal_akhir ?? ""))
            );
            const latestRiwayat = riwayatList[0];
            if (!latestRiwayat) continue;

            const namaPaket = latestRiwayat.paket?.nama_paket;
            const tanggalDaftar = m.tanggal_daftar;
            const tanggalAkhir = latestRiwayat.tanggal_akhir;

            // Pastikan memenuhi validasi ketat FastAPI AI & hanya member Aktif / Segera Berakhir
            if (!VALID_AI_PACKAGES.has(namaPaket)) continue;
            if (!tanggalDaftar || !tanggalAkhir) continue;
            if (tanggalAkhir < tanggalAcuan) continue;
            if (tanggalDaftar > tanggalAkhir || tanggalDaftar > tanggalAcuan) continue;

            const jumlahPerpanjangan = Math.max(0, riwayatList.length - 1);
            const tanggalKunjungan = visitsByMember.get(m.id_membership) ?? [];

            memberMetaMap.set(m.id_membership, {
                nomor_kartu: m.nomor_kartu,
                nama_pengunjung: m.pengunjung?.nama_pengunjung ?? null,
                nama_paket: namaPaket,
                tanggal_akhir: tanggalAkhir,
            });

            eligibleMembers.push({
                id_member: m.id_membership,
                nama_paket: namaPaket,
                tanggal_daftar: tanggalDaftar,
                tanggal_akhir: tanggalAkhir,
                jumlah_perpanjangan: jumlahPerpanjangan,
                tanggal_kunjungan: tanggalKunjungan,
            });
        }

        if (eligibleMembers.length === 0) {
            return response(res, 200, "Tidak ada member yang memenuhi syarat untuk diprediksi", {
                model_version: null,
                tanggal_acuan: tanggalAcuan,
                total_diprediksi: 0,
                hasil: [],
            });
        }

        // 4. Kirim ke FastAPI secara batch (maks 100 member per panggilan)
        let modelVersion = null;
        const allResults = [];

        for (let i = 0; i < eligibleMembers.length; i += AI_BATCH_SIZE) {
            const batch = eligibleMembers.slice(i, i + AI_BATCH_SIZE);
            const aiResponse = await callAiService("/api/v1/predict-renewal-risk", {
                tanggal_acuan: tanggalAcuan,
                members: batch,
            });

            if (aiResponse?.data?.model_version) {
                modelVersion = aiResponse.data.model_version;
            }

            const batchResults = aiResponse?.data?.hasil ?? [];
            allResults.push(...batchResults);
        }

        // 5. Simpan label risiko terbaru ke tabel membership (risiko_ai & risiko_updated_at)
        const nowIso = new Date().toISOString();
        await Promise.all(
            allResults.map((item) =>
                supabase
                    .from("membership")
                    .update({
                        risiko_ai: item.label,
                        risiko_updated_at: nowIso,
                    })
                    .eq("id_membership", item.id_member)
            )
        );

        // 6. Gabungkan hasil prediksi dengan info dasar member untuk Frontend
        const enrichedResults = allResults.map((item) => {
            const meta = memberMetaMap.get(item.id_member) ?? {};
            return {
                id_membership: item.id_member,
                nomor_kartu: meta.nomor_kartu ?? null,
                nama_pengunjung: meta.nama_pengunjung ?? null,
                nama_paket: meta.nama_paket ?? item.fitur?.nama_paket ?? null,
                tanggal_akhir: meta.tanggal_akhir ?? null,
                skor: item.skor,
                label: item.label,
                fitur: item.fitur,
            };
        });

        return response(res, 200, "Prediksi risiko member berhasil diambil", {
            model_version: modelVersion,
            tanggal_acuan: tanggalAcuan,
            total_diprediksi: enrichedResults.length,
            hasil: enrichedResults,
        });
    } catch (err) {
        return next(err);
    }
};

export const generateDraftMessage = async (req, res, next) => {
    try {
        const { id_membership, tanggal_acuan } = req.validated;
        const tanggalAcuan = tanggal_acuan || getTodayWIB();

        // Ambil nama pengunjung & riwayat membership terbaru (beserta nama paket & tanggal akhir)
        const { data: member, error } = await supabase
            .from("membership")
            .select(
                "id_membership, pengunjung (nama_pengunjung), riwayat_membership (tanggal_mulai, tanggal_akhir, paket (nama_paket))"
            )
            .eq("id_membership", id_membership)
            .order("tanggal_akhir", {
                referencedTable: "riwayat_membership",
                ascending: false,
            })
            .limit(1, { referencedTable: "riwayat_membership" })
            .maybeSingle();

        if (error) return next(error);
        if (!member) {
            return next(new NotFoundError("Member tidak ditemukan"));
        }

        const latestRiwayat = member.riwayat_membership?.[0];
        if (!latestRiwayat?.tanggal_akhir || !latestRiwayat?.paket?.nama_paket) {
            return next(new InvariantError("Member belum memiliki riwayat membership aktif"));
        }

        const nama = member.pengunjung?.nama_pengunjung;
        if (!nama) {
            return next(new InvariantError("Nama pengunjung member tidak ditemukan"));
        }

        // Hanya kirim nama, paket, tanggal jatuh tempo, & tanggal acuan (tanpa no_telp/alamat)
        const aiResponse = await callAiService("/api/v1/generate-reminder", {
            nama,
            nama_paket: latestRiwayat.paket.nama_paket,
            tanggal_jatuh_tempo: latestRiwayat.tanggal_akhir,
            tanggal_acuan: tanggalAcuan,
        });

        return response(
            res,
            200,
            aiResponse?.message || "Draf pesan berhasil dibuat",
            {
                id_membership: member.id_membership,
                nama,
                nama_paket: latestRiwayat.paket.nama_paket,
                tanggal_jatuh_tempo: latestRiwayat.tanggal_akhir,
                draf: aiResponse?.data?.draf ?? null,
                sumber: aiResponse?.data?.sumber ?? null,
                sisa_hari: aiResponse?.data?.sisa_hari ?? null,
            }
        );
    } catch (err) {
        return next(err);
    }
};
