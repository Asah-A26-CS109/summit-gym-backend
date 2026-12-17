import { supabase } from "../../../config/db.js";
import InvariantError from "../../../exceptions/invariant-error.js";
import NotFoundError from "../../../exceptions/not-found-error.js";
import response from "../../../utils/response.js";
import generateTransactionCode from "../../../utils/transaction-code.js";

const getTodayWIB = () =>
    new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

const getCurrentTimeWIB = () =>
    new Date().toLocaleTimeString("en-GB", {
        timeZone: "Asia/Jakarta",
        hour12: false,
    }); // format "HH:MM:SS"

export const getAllVisits = async (req, res, next) => {
    try {
        const { filter, tanggal_mulai, tanggal_akhir, search, page } = req.validated;
        const today = getTodayWIB();

        const limit = 8;
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit - 1;

        // 1. Query ringan untuk 4 summary card (hanya kunjungan hari ini atau yang sedang berkunjung)
        const summaryPromise = supabase
            .from("kunjungan")
            .select("tanggal_kunjungan, status_pengunjung, waktu_check_out")
            .or(`tanggal_kunjungan.eq.${today},waktu_check_out.is.null`);

        // 2. Jika ada filter search, cari id_pengunjung yang cocok (tanpa join berat)
        let matchingVisitorIds = [];
        if (search && search.trim()) {
            const keyword = search.trim();
            const { data: matchedVisitors, error: errVisitors } = await supabase
                .from("pengunjung")
                .select("id_pengunjung")
                .ilike("nama_pengunjung", `%${keyword}%`);

            if (errVisitors) return next(errVisitors);
            matchingVisitorIds = (matchedVisitors ?? []).map((v) => v.id_pengunjung);
        }

        // 3. Query utama dengan filter & pagination langsung di SQL (hanya join 8 baris!)
        let listQuery = supabase
            .from("kunjungan")
            .select(
                "id_kunjungan, id_pengunjung, id_riwayat, id_paket, tanggal_kunjungan, status_pengunjung, nomor_loker, waktu_check_in, waktu_check_out, pengunjung (id_pengunjung, nama_pengunjung), paket (id_paket, nama_paket), riwayat_membership (id_membership, paket (id_paket, nama_paket), membership (id_membership, nomor_kartu, pengunjung (id_pengunjung, nama_pengunjung)))",
                { count: "exact" }
            )
            .order("tanggal_kunjungan", { ascending: false })
            .order("waktu_check_in", { ascending: false })
            .order("id_kunjungan", { ascending: false });

        if (filter) {
            const normalized = filter.toLowerCase().trim();
            if (normalized === "sedang berkunjung" || normalized === "sedang_berkunjung") {
                listQuery = listQuery.is("waktu_check_out", null);
            } else if (normalized === "member" || normalized === "membership") {
                listQuery = listQuery.eq("status_pengunjung", "Membership");
            } else if (normalized === "non-member" || normalized === "non-membership") {
                listQuery = listQuery.eq("status_pengunjung", "Non-Membership");
            }
        }

        if (tanggal_mulai) {
            const startStr = new Date(tanggal_mulai).toLocaleDateString("en-CA");
            listQuery = listQuery.gte("tanggal_kunjungan", startStr);
        }

        if (tanggal_akhir) {
            const endStr = new Date(tanggal_akhir).toLocaleDateString("en-CA");
            listQuery = listQuery.lte("tanggal_kunjungan", endStr);
        }

        if (search && search.trim()) {
            const keyword = search.trim();
            const orFilters = [`nomor_loker.ilike.%${keyword}%`];
            if (matchingVisitorIds.length > 0) {
                orFilters.push(`id_pengunjung.in.(${matchingVisitorIds.join(",")})`);
            }
            listQuery = listQuery.or(orFilters.join(","));
        }

        listQuery = listQuery.range(startIndex, endIndex);

        const [summaryResult, listResult] = await Promise.all([summaryPromise, listQuery]);

        if (summaryResult.error) return next(summaryResult.error);
        if (listResult.error) return next(listResult.error);

        const summary = {
            kunjungan_hari_ini: 0,
            member: 0,
            non_member: 0,
            sedang_berkunjung: 0,
        };

        for (const v of summaryResult.data ?? []) {
            if (v.tanggal_kunjungan === today) {
                summary.kunjungan_hari_ini += 1;
                if (v.status_pengunjung === "Membership") {
                    summary.member += 1;
                } else {
                    summary.non_member += 1;
                }
            }
            if (!v.waktu_check_out) {
                summary.sedang_berkunjung += 1;
            }
        }

        const paginatedVisits = (listResult.data ?? []).map((item) => {
            const namaPengunjung =
                item.pengunjung?.nama_pengunjung ??
                item.riwayat_membership?.membership?.pengunjung?.nama_pengunjung ??
                null;
            const namaPaket =
                item.paket?.nama_paket ??
                item.riwayat_membership?.paket?.nama_paket ??
                null;
            const idMembership =
                item.riwayat_membership?.id_membership ??
                item.riwayat_membership?.membership?.id_membership ??
                null;

            return {
                id_kunjungan: item.id_kunjungan,
                id_pengunjung: item.id_pengunjung,
                id_membership: idMembership,
                nama_pengunjung: namaPengunjung,
                status_pengunjung: item.status_pengunjung,
                nama_paket: namaPaket,
                nomor_loker: item.nomor_loker ?? null,
                tanggal_kunjungan: item.tanggal_kunjungan,
                waktu_check_in: item.waktu_check_in
                    ? `${String(item.waktu_check_in).slice(0, 5)} WIB`
                    : null,
                waktu_check_out: item.waktu_check_out
                    ? `${String(item.waktu_check_out).slice(0, 5)} WIB`
                    : null,
                status_kunjungan: item.waktu_check_out ? "Selesai" : "Aktif",
            };
        });

        const totalData = listResult.count ?? 0;
        const totalPages = Math.ceil(totalData / limit);

        return response(res, 200, "Data kehadiran berhasil diambil", {
            summary,
            visits: paginatedVisits,
            pagination: {
                page,
                limit,
                total_data: totalData,
                total_pages: totalPages,
            },
        });
    } catch (err) {
        return next(err);
    }
};

export const getNonMemberVisitors = async (req, res, next) => {
    const { search } = req.validated;

    let query = supabase
        .from("pengunjung")
        .select(
            "id_pengunjung, nama_pengunjung, no_telp, jenis_kelamin, alamat_pengunjung, membership (id_membership), kunjungan (tanggal_kunjungan)"
        )
        .order("id_pengunjung", { ascending: false })
        .order("tanggal_kunjungan", {
            referencedTable: "kunjungan",
            ascending: false,
        });

    if (search) {
        const keyword = search.trim();
        query = query.or(`nama_pengunjung.ilike.%${keyword}%,no_telp.ilike.%${keyword}%`);
    }

    const { data, error } = await query;
    if (error) return next(error);

    // Ambil hanya pengunjung yang bukan member (tidak punya record di membership)
    const nonMembers = data
        .filter((p) => !p.membership || p.membership.length === 0)
        .map(({ membership, kunjungan, ...visitor }) => ({
            ...visitor,
            total_kunjungan: (kunjungan ?? []).length,
            tanggal_kunjungan_terakhir: kunjungan?.[0]?.tanggal_kunjungan ?? null,
        }));

    return response(res, 200, "Daftar pengunjung non-member berhasil diambil", nonMembers);
};

export const getActiveVisits = async (req, res, next) => {
    const { search } = req.validated;

    const { data, error } = await supabase
        .from("kunjungan")
        .select(
            "id_kunjungan, id_pengunjung, tanggal_kunjungan, status_pengunjung, nomor_loker, waktu_check_in, pengunjung (id_pengunjung, nama_pengunjung), riwayat_membership (id_membership, membership (id_membership, pengunjung (id_pengunjung, nama_pengunjung)))"
        )
        .is("waktu_check_out", null)
        .order("tanggal_kunjungan", { ascending: false })
        .order("waktu_check_in", { ascending: false })
        .order("id_kunjungan", { ascending: false });

    if (error) return next(error);

    let activeVisits = data.map((item) => {
        const namaPengunjung =
            item.pengunjung?.nama_pengunjung ??
            item.riwayat_membership?.membership?.pengunjung?.nama_pengunjung ??
            null;
        const idMembership =
            item.riwayat_membership?.id_membership ??
            item.riwayat_membership?.membership?.id_membership ??
            null;

        return {
            id_kunjungan: item.id_kunjungan,
            id_pengunjung: item.id_pengunjung,
            id_membership: idMembership,
            nama_pengunjung: namaPengunjung,
            status_pengunjung: item.status_pengunjung,
            nomor_loker: item.nomor_loker ?? null,
            tanggal_kunjungan: item.tanggal_kunjungan,
            waktu_check_in: item.waktu_check_in
                ? `${String(item.waktu_check_in).slice(0, 5)} WIB`
                : null,
        };
    });

    if (search) {
        const keyword = search.toLowerCase().trim();
        activeVisits = activeVisits.filter(
            (v) =>
                v.nama_pengunjung?.toLowerCase().includes(keyword) ||
                v.nomor_loker?.toLowerCase().includes(keyword)
        );
    }

    return response(
        res,
        200,
        "Daftar pengunjung yang sedang berkunjung berhasil diambil",
        activeVisits
    );
};

export const checkInMember = async (req, res, next) => {
    const { id_membership, nomor_loker } = req.validated;
    const today = getTodayWIB();
    const currentTime = getCurrentTimeWIB();

    // 1. Ambil data membership beserta riwayat terakhirnya
    const { data: member, error: errMember } = await supabase
        .from("membership")
        .select(
            "id_membership, id_pengunjung, riwayat_membership (id_riwayat, id_paket, tanggal_akhir)"
        )
        .eq("id_membership", id_membership)
        .order("tanggal_akhir", {
            referencedTable: "riwayat_membership",
            ascending: false,
        })
        .limit(1, { referencedTable: "riwayat_membership" })
        .maybeSingle();

    if (errMember) return next(errMember);
    if (!member) {
        return next(new NotFoundError("Member tidak ditemukan"));
    }

    const latestRiwayat = member.riwayat_membership?.[0];
    if (!latestRiwayat || !latestRiwayat.tanggal_akhir || latestRiwayat.tanggal_akhir < today) {
        return next(
            new InvariantError(
                "Membership telah kadaluwarsa. Check-in tidak dapat diproses sebelum diperpanjang."
            )
        );
    }

    // 2. Insert data kunjungan member
    const { data: visit, error: errVisit } = await supabase
        .from("kunjungan")
        .insert({
            id_pengunjung: member.id_pengunjung,
            id_riwayat: latestRiwayat.id_riwayat,
            id_paket: latestRiwayat.id_paket,
            tanggal_kunjungan: today,
            status_pengunjung: "Membership",
            nomor_loker: nomor_loker || null,
            waktu_check_in: currentTime,
            waktu_check_out: null,
        })
        .select()
        .single();

    if (errVisit) return next(errVisit);

    return response(res, 201, "Check-in member berhasil dicatat", visit);
};

export const checkInNonMember = async (req, res, next) => {
    const {
        id_pengunjung: existingVisitorId,
        nama_pengunjung,
        no_telp,
        jenis_kelamin,
        alamat_pengunjung,
        id_paket,
        nomor_loker,
        metode_pembayaran,
        status_pembayaran,
    } = req.validated;

    const today = getTodayWIB();
    const currentTime = getCurrentTimeWIB();

    // 1. Pastikan paket harian ada
    const { data: paket, error: errPaket } = await supabase
        .from("paket")
        .select("id_paket, nama_paket, harga")
        .eq("id_paket", id_paket)
        .maybeSingle();

    if (errPaket) return next(errPaket);
    if (!paket) {
        return next(new NotFoundError("Paket tidak ditemukan"));
    }

    // 2. Jika pernah berkunjung -> cek id_pengunjung; jika baru -> insert pengunjung baru
    let visitorId = existingVisitorId;
    let visitorName = nama_pengunjung;

    if (existingVisitorId) {
        const { data: existingVisitor, error: errVisitor } = await supabase
            .from("pengunjung")
            .select("id_pengunjung, nama_pengunjung")
            .eq("id_pengunjung", existingVisitorId)
            .maybeSingle();

        if (errVisitor) return next(errVisitor);
        if (!existingVisitor) {
            return next(new NotFoundError("Pengunjung tidak ditemukan"));
        }

        visitorId = existingVisitor.id_pengunjung;
        visitorName = existingVisitor.nama_pengunjung;
    } else {
        const { data: newVisitor, error: errNewVisitor } = await supabase
            .from("pengunjung")
            .insert({
                nama_pengunjung,
                no_telp,
                jenis_kelamin,
                alamat_pengunjung,
            })
            .select("id_pengunjung, nama_pengunjung")
            .single();

        if (errNewVisitor) return next(errNewVisitor);

        visitorId = newVisitor.id_pengunjung;
        visitorName = newVisitor.nama_pengunjung;
    }

    // 3. Insert data kunjungan non-member
    const { data: visit, error: errVisit } = await supabase
        .from("kunjungan")
        .insert({
            id_pengunjung: visitorId,
            id_riwayat: null,
            id_paket: paket.id_paket,
            tanggal_kunjungan: today,
            status_pengunjung: "Non-Membership",
            nomor_loker: nomor_loker || null,
            waktu_check_in: currentTime,
            waktu_check_out: null,
        })
        .select()
        .single();

    if (errVisit) return next(errVisit);

    // 4. Generate kode_transaksi & catat transaksi tiket harian otomatis
    const { data: latestTransaction, error: errLatestTransaction } = await supabase
        .from("transaksi")
        .select("kode_transaksi")
        .order("id_transaksi", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (errLatestTransaction) return next(errLatestTransaction);

    const kode_transaksi = generateTransactionCode(latestTransaction?.kode_transaksi ?? null);

    const { data: transaksi, error: errTransaksi } = await supabase
        .from("transaksi")
        .insert({
            id_kategori: 2,
            id_kunjungan: visit.id_kunjungan,
            kode_transaksi,
            total_transaksi: Number(paket.harga),
            metode_pembayaran,
            status_pembayaran,
            tanggal_transaksi: new Date().toISOString(),
            deskripsi: `Kunjungan harian Non-member (${visitorName})`,
        })
        .select()
        .single();

    if (errTransaksi) return next(errTransaksi);

    return response(res, 201, "Check-in non-member berhasil dicatat", {
        kunjungan: visit,
        transaksi,
    });
};

export const checkOutVisit = async (req, res, next) => {
    const { id } = req.params;
    const currentTime = getCurrentTimeWIB();

    const { data: visit, error: errFind } = await supabase
        .from("kunjungan")
        .select("id_kunjungan, waktu_check_out")
        .eq("id_kunjungan", id)
        .maybeSingle();

    if (errFind) return next(errFind);
    if (!visit) {
        return next(new NotFoundError("Data kunjungan tidak ditemukan"));
    }

    if (visit.waktu_check_out) {
        return next(new InvariantError("Pengunjung sudah melakukan check-out"));
    }

    const { data: updatedVisit, error: errUpdate } = await supabase
        .from("kunjungan")
        .update({ waktu_check_out: currentTime })
        .eq("id_kunjungan", id)
        .select()
        .single();

    if (errUpdate) return next(errUpdate);

    return response(res, 200, "Check-out berhasil dicatat", updatedVisit);
};
