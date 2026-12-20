import { supabase } from "../../../config/db.js";
import NotFoundError from "../../../exceptions/not-found-error.js";
import response from "../../../utils/response.js";
import getMembershipStatus from "../../members/utils/membership-status.js";

export const getAllSubscriptions = async (req, res, next) => {
    const { status, nama, page } = req.validated;

    const { data, error } = await supabase
        .from("membership")
        .select(
            "id_membership, nomor_kartu, pengunjung!inner (id_pengunjung, nama_pengunjung), riwayat_membership (id_riwayat, tanggal_mulai, tanggal_akhir, paket (id_paket, nama_paket))"
        )
        .order("id_membership", { ascending: false })
        .order("tanggal_mulai", {
            referencedTable: "riwayat_membership",
            ascending: false,
        })
        .limit(1, { referencedTable: "riwayat_membership" });

    if (error) return next(error);

    const allMembers = data.map((item) => {
        const riwayat = item.riwayat_membership?.[0] ?? null;

        return {
            id_membership: item.id_membership,
            nomor_kartu: item.nomor_kartu,
            nama_pengunjung: item.pengunjung?.nama_pengunjung ?? null,
            id_paket: riwayat?.paket?.id_paket ?? null,
            nama_paket: riwayat?.paket?.nama_paket ?? null,
            tanggal_mulai: riwayat?.tanggal_mulai ?? null,
            tanggal_akhir: riwayat?.tanggal_akhir ?? null,
            status_membership: getMembershipStatus(riwayat),
        };
    });

    // Hitung summary untuk 3 card di atas & badge tab dari seluruh member (sebelum filter)
    const summary = {
        aktif: 0,
        segera_berakhir: 0,
        kadaluwarsa: 0,
        perlu_perpanjangan: 0,
    };

    for (const member of allMembers) {
        if (member.status_membership === "Aktif") {
            summary.aktif += 1;
        } else if (member.status_membership === "Segera Berakhir") {
            summary.segera_berakhir += 1;
            summary.perlu_perpanjangan += 1;
        } else {
            summary.kadaluwarsa += 1;
            summary.perlu_perpanjangan += 1;
        }
    }

    let filteredMembers = allMembers;

    if (status) {
        const normalizedStatus = status.toLowerCase().trim();
        if (normalizedStatus === "perlu_perpanjangan" || normalizedStatus === "perlu perpanjangan") {
            filteredMembers = filteredMembers.filter(
                (item) =>
                    item.status_membership === "Segera Berakhir" ||
                    item.status_membership === "Kadaluwarsa"
            );
        } else if (normalizedStatus === "aktif") {
            filteredMembers = filteredMembers.filter(
                (item) => item.status_membership === "Aktif"
            );
        } else if (normalizedStatus === "segera_berakhir" || normalizedStatus === "segera berakhir") {
            filteredMembers = filteredMembers.filter(
                (item) => item.status_membership === "Segera Berakhir"
            );
        } else if (normalizedStatus === "kadaluwarsa") {
            filteredMembers = filteredMembers.filter(
                (item) => item.status_membership === "Kadaluwarsa"
            );
        }
        // jika status === "semua", tidak perlu difilter
    }

    if (nama) {
        const keyword = nama.toLowerCase().trim();
        filteredMembers = filteredMembers.filter((item) =>
            item.nama_pengunjung?.toLowerCase().includes(keyword)
        );
    }

    // Pagination
    const limit = 8;
    const totalData = filteredMembers.length;
    const totalPages = Math.ceil(totalData / limit);
    const startIndex = (page - 1) * limit;
    const paginatedMembers = filteredMembers.slice(startIndex, startIndex + limit);

    return response(res, 200, "Data langganan berhasil diambil", {
        summary,
        members: paginatedMembers,
        pagination: {
            page,
            limit,
            total_data: totalData,
            total_pages: totalPages,
        },
    });
};

export const renewSubscription = async (req, res, next) => {
    const {
        id_membership,
        id_paket,
        tanggal_mulai,
        metode_pembayaran,
        status_pembayaran,
    } = req.validated;

    // 1. Pastikan member ada
    const { data: member, error: errMember } = await supabase
        .from("membership")
        .select("id_membership")
        .eq("id_membership", id_membership)
        .maybeSingle();

    if (errMember) return next(errMember);
    if (!member) {
        return next(new NotFoundError("Member tidak ditemukan"));
    }

    // 2. Ambil detail paket (durasi & harga)
    const { data: paket, error: errPaket } = await supabase
        .from("paket")
        .select("id_paket, durasi, harga")
        .eq("id_paket", id_paket)
        .maybeSingle();

    if (errPaket) return next(errPaket);
    if (!paket) {
        return next(new NotFoundError("Paket tidak ditemukan"));
    }

    // 3. Hitung tanggal_akhir otomatis (+30 hari * durasi)
    const startDate = new Date(tanggal_mulai);
    const tanggalMulaiFormatted = startDate.toLocaleDateString("en-CA");

    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + paket.durasi * 30);
    const tanggal_akhir = endDate.toLocaleDateString("en-CA");

    // 3b. Ambil riwayat terakhir sebelum perpanjangan untuk menentukan jenis_periode & label_churn
    const { data: prevRiwayat, error: errPrevRiwayat } = await supabase
        .from("riwayat_membership")
        .select("id_riwayat, tanggal_akhir, label_churn")
        .eq("id_membership", id_membership)
        .order("tanggal_akhir", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (errPrevRiwayat) return next(errPrevRiwayat);

    let jenis_periode = "perpanjangan";
    if (prevRiwayat?.tanggal_akhir) {
        const graceLimit = new Date(`${prevRiwayat.tanggal_akhir}T00:00:00Z`);
        graceLimit.setUTCDate(graceLimit.getUTCDate() + 7);
        const graceLimitStr = graceLimit.toISOString().slice(0, 10);

        const isWithinGrace = tanggalMulaiFormatted <= graceLimitStr;
        jenis_periode = isWithinGrace ? "perpanjangan" : "reaktivasi";

        // Update label_churn pada periode sebelumnya jika masih null
        if (prevRiwayat.label_churn === null) {
            const { error: errUpdatePrev } = await supabase
                .from("riwayat_membership")
                .update({ label_churn: isWithinGrace ? 0 : 1 })
                .eq("id_riwayat", prevRiwayat.id_riwayat);

            if (errUpdatePrev) return next(errUpdatePrev);
        }
    }

    // 4. Insert riwayat_membership baru
    const { data: riwayat, error: errRiwayat } = await supabase
        .from("riwayat_membership")
        .insert({
            id_membership,
            id_paket,
            tanggal_mulai: tanggalMulaiFormatted,
            tanggal_akhir,
            jenis_periode,
            label_churn: null,
        })
        .select()
        .single();

    if (errRiwayat) return next(errRiwayat);

    // 5. Generate kode_transaksi otomatis
    const { data: lastTransaksi, error: errLastTransaksi } = await supabase
        .from("transaksi")
        .select("kode_transaksi")
        .order("id_transaksi", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (errLastTransaksi) return next(errLastTransaksi);

    const lastTrxNumber = lastTransaksi?.kode_transaksi
        ? Number(lastTransaksi.kode_transaksi.split("-")[1])
        : 0;
    const kode_transaksi = `TRX-${String(lastTrxNumber + 1).padStart(4, "0")}`;

    // 6. Insert transaksi otomatis
    const { data: transaksi, error: errTransaksi } = await supabase
        .from("transaksi")
        .insert({
            id_kategori: 10,
            id_riwayat: riwayat.id_riwayat,
            kode_transaksi,
            metode_pembayaran,
            status_pembayaran,
            total_transaksi: paket.harga,
            tanggal_transaksi: new Date().toISOString(),
            deskripsi: "Perpanjangan membership",
        })
        .select()
        .single();

    if (errTransaksi) return next(errTransaksi);

    return response(res, 201, "Perpanjangan membership berhasil disimpan", {
        riwayat,
        transaksi,
    });
};
