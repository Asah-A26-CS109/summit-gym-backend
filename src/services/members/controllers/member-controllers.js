import { supabase } from "../../../config/db.js"
import InvariantError from "../../../exceptions/invariant-error.js"
import NotFoundError from "../../../exceptions/not-found-error.js"
import response from "../../../utils/response.js"
import generateTransactionCode from "../../../utils/transaction-code.js"
import getMembershipStatus from "../utils/membership-status.js"
import pickDefined from "../utils/pick-defined.js"

const getTodayWIB = () =>
    new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

const pickCurrentRiwayat = (riwayatList = []) => {
    if (!riwayatList || riwayatList.length === 0) return null;
    const today = getTodayWIB();
    const activeToday = riwayatList.find(
        (r) =>
            r.tanggal_mulai &&
            r.tanggal_akhir &&
            r.tanggal_mulai <= today &&
            r.tanggal_akhir >= today
    );
    return activeToday ?? riwayatList[0];
};

export const getAllMembers = async (req, res, next) => {
    const { nama, status, paket, page, risiko_ai } = req.validated;

    let query = supabase.from("membership")
        .select("pengunjung!inner (id_pengunjung, nama_pengunjung, no_telp, jenis_kelamin, alamat_pengunjung), id_membership, nomor_kartu, risiko_ai, risiko_updated_at, riwayat_membership (id_riwayat, paket (id_paket, nama_paket, durasi, harga), tanggal_mulai, tanggal_akhir)")
        .order("id_membership", { ascending: false })
        .order("tanggal_mulai", {
            referencedTable: "riwayat_membership", ascending: false,
        })

    if (nama) {
        query = query.ilike("pengunjung.nama_pengunjung", `%${nama}%`);
    }

    const { data, error } = await query;

    if (error) return next(error);

    let result = data.map((item) => {
        const riwayat = pickCurrentRiwayat(item.riwayat_membership);

        return {
            id_membership: item.id_membership,
            nomor_kartu: item.nomor_kartu,
            id_riwayat: riwayat?.id_riwayat,
            nama_paket: riwayat?.paket?.nama_paket ?? null,
            harga_paket: riwayat?.paket?.harga ? Number(riwayat.paket.harga) : null,
            durasi_bulan: riwayat?.paket?.durasi ?? null,
            durasi_hari: riwayat?.paket?.durasi ? riwayat.paket.durasi * 30 : null,
            tanggal_mulai: riwayat?.tanggal_mulai ?? null,
            tanggal_akhir: riwayat?.tanggal_akhir ?? null,
            nama: item.pengunjung?.nama_pengunjung,
            jenis_kelamin: item.pengunjung?.jenis_kelamin,
            no_telp: item.pengunjung?.no_telp,
            alamat_pengunjung: item.pengunjung?.alamat_pengunjung ?? null,
            status_membership: getMembershipStatus(riwayat),
            risiko_ai: item.risiko_ai ?? null,
            risiko_updated_at: item.risiko_updated_at ?? null
        }
    });

    if (status) {
        result = result.filter((item) => item.status_membership.toLowerCase() === status.toLowerCase());
    }

    if (paket) {
        result = result.filter((item) => item.nama_paket?.toLowerCase() === paket.toLowerCase());
    }

    if (risiko_ai) {
        result = result.filter((item) => item.risiko_ai?.toLowerCase() === risiko_ai.toLowerCase());
    }

    // Pagination
    const limit = 8;
    const totalData = result.length;
    const totalPages = Math.ceil(totalData / limit);
    const startIndex = (page - 1) * limit;
    const paginatedMembers = result.slice(startIndex, startIndex + limit);

    return response(res, 200, "Data seluruh member berhasil diambil", {
        members: paginatedMembers,
        pagination: {
            page,
            limit,
            total_data: totalData,
            total_pages: totalPages,
        },
    });

}

export const getMemberById = async (req, res, next) => {
    const { id } = req.params;
    const { data, error } = await supabase
        .from("membership")
        .select("id_membership, nomor_kartu, risiko_ai, risiko_updated_at, pengunjung (nama_pengunjung, jenis_kelamin, no_telp, alamat_pengunjung), riwayat_membership (tanggal_mulai, tanggal_akhir, paket (nama_paket, durasi, harga))")
        .eq("id_membership", id)
        .order("tanggal_mulai", {
            referencedTable: "riwayat_membership",
            ascending: false,
        })
        .maybeSingle();

    if (error) {
        return next(error);
    }

    if (!data) {
        return next(new NotFoundError("Member tidak ditemukan"));
    }

    const latestRiwayat = pickCurrentRiwayat(data.riwayat_membership);

    const result = {
        id_membership: data.id_membership,
        nomor_kartu: data.nomor_kartu,
        nama_pengunjung: data.pengunjung?.nama_pengunjung ?? null,
        jenis_kelamin: data.pengunjung?.jenis_kelamin ?? null,
        no_telp: data.pengunjung?.no_telp ?? null,
        alamat_pengunjung: data.pengunjung?.alamat_pengunjung ?? null,
        nama_paket: latestRiwayat?.paket?.nama_paket ?? null,
        harga_paket: latestRiwayat?.paket?.harga ? Number(latestRiwayat.paket.harga) : null,
        durasi_bulan: latestRiwayat?.paket?.durasi ?? null,
        durasi_hari: latestRiwayat?.paket?.durasi ? latestRiwayat.paket.durasi * 30 : null,
        tanggal_mulai: latestRiwayat?.tanggal_mulai ?? null,
        tanggal_akhir: latestRiwayat?.tanggal_akhir ?? null,
        status_membership: getMembershipStatus(latestRiwayat),
        risiko_ai: data.risiko_ai ?? null,
        risiko_updated_at: data.risiko_updated_at ?? null,
    };

    return response(res, 200, "Detail member berhasil diambil", result);
}

export const getMemberSubscriptions = async (req, res, next) => {
    const { id } = req.params;
    const { page } = req.validated;

    // Cek apakah member ada
    const { data: member, error: errMember } = await supabase
        .from("membership")
        .select("id_membership")
        .eq("id_membership", id)
        .maybeSingle();

    if (errMember) return next(errMember);
    if (!member) return next(new NotFoundError("Member tidak ditemukan"));

    const limit = 8;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit - 1;

    const { data, count, error } = await supabase
        .from("riwayat_membership")
        .select("id_riwayat, paket (nama_paket), tanggal_mulai, tanggal_akhir", { count: "exact" })
        .eq("id_membership", id)
        .range(startIndex, endIndex)
        .order("tanggal_mulai", { ascending: false })

    if (error) return next(error)

    const riwayat_membership = data.map((r) => ({
        id_riwayat: r.id_riwayat,
        nama_paket: r.paket?.nama_paket ?? null,
        tanggal_mulai: r.tanggal_mulai,
        tanggal_akhir: r.tanggal_akhir,
        status_membership: getMembershipStatus(r),
    }));

    const totalData = count ?? 0;
    const totalPages = Math.ceil(totalData / limit);

    return response(res, 200, "Riwayat membership member berhasil diambil", {
        riwayat_membership: riwayat_membership,
        pagination: {
            page,
            limit,
            total_data: totalData,
            total_pages: totalPages,
        }
    });
}

export const getMemberVisits = async (req, res, next) => {
    const { id } = req.params;
    const { page } = req.validated;

    // Cek apakah member ada
    const { data: member, error: errMember } = await supabase
        .from("membership")
        .select("id_membership, id_pengunjung")
        .eq("id_membership", id)
        .maybeSingle();

    if (errMember) return next(errMember);
    if (!member) return next(new NotFoundError("Member tidak ditemukan"));

    // Ambil seluruh riwayat kunjungan milik pengunjung tersebut (sebelum & sesudah jadi member)
    const limit = 8;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit - 1;

    const { data, count, error } = await supabase
        .from("kunjungan")
        .select("id_kunjungan, tanggal_kunjungan, waktu_check_in, waktu_check_out, nomor_loker", {
            count: "exact",
        })
        .eq("id_pengunjung", member.id_pengunjung)
        .order("tanggal_kunjungan", { ascending: false })
        .order("waktu_check_in", { ascending: false })
        .order("id_kunjungan", { ascending: false })
        .range(startIndex, endIndex);

    if (error) return next(error);

    // Format waktu menjadi HH:MM WIB
    const riwayat_kunjungan = data.map((visit) => ({
        ...visit,
        waktu_check_in: visit.waktu_check_in
            ? `${String(visit.waktu_check_in).slice(0, 5)} WIB`
            : null,
        waktu_check_out: visit.waktu_check_out
            ? `${String(visit.waktu_check_out).slice(0, 5)} WIB`
            : null,
    }));

    const totalData = count ?? 0;
    const totalPages = Math.ceil(totalData / limit);

    return response(res, 200, "Riwayat kunjungan member berhasil diambil", {
        riwayat_kunjungan,
        pagination: {
            page,
            limit,
            total_data: totalData,
            total_pages: totalPages,
        },
    });
}

export const addNewMember = async (req, res, next) => {
    const {
        id_pengunjung: existingVisitorId,
        nama_pengunjung,
        no_telp,
        jenis_kelamin,
        alamat_pengunjung,
        id_paket,
        tanggal_mulai,
        metode_pembayaran,
        status_pembayaran,
    } = req.validated

    let visitorId = existingVisitorId;

    if (existingVisitorId) {
        // Pastikan pengunjung ada dan belum terdaftar sebagai member
        const { data: existingVisitor, error: errVisitor } = await supabase
            .from("pengunjung")
            .select("id_pengunjung, membership (id_membership)")
            .eq("id_pengunjung", existingVisitorId)
            .maybeSingle();

        if (errVisitor) return next(errVisitor);
        if (!existingVisitor) {
            return next(new NotFoundError("Pengunjung tidak ditemukan"));
        }
        if (existingVisitor.membership && existingVisitor.membership.length > 0) {
            return next(new InvariantError("Pengunjung tersebut sudah terdaftar sebagai member"));
        }

        visitorId = existingVisitor.id_pengunjung;
    } else {
        // Insert pengunjung baru
        const { data: pengunjung, error: errPengunjung } = await supabase
            .from("pengunjung")
            .insert({
                nama_pengunjung,
                no_telp,
                jenis_kelamin,
                alamat_pengunjung
            })
            .select()
            .single();

        if (errPengunjung) return next(errPengunjung);

        visitorId = pengunjung.id_pengunjung;
    }

    // Ambil data membership terakhir
    const { data: lastMember, error: errLast } = await supabase
        .from("membership")
        .select("nomor_kartu")
        .order("id_membership", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (errLast) return next(errLast);

    const lastNumber = lastMember?.nomor_kartu
        ? Number(lastMember.nomor_kartu.split("-")[1])
        : 0;
    const nomor_kartu = `MBR-${String(lastNumber + 1).padStart(4, "0")}`;

    // Insert membership
    const { data: membership, error: errMembership } = await supabase
        .from("membership")
        .insert({
            id_pengunjung: visitorId,
            nomor_kartu,
            tanggal_daftar: new Date().toLocaleDateString("en-CA")
        })
        .select()
        .single();

    if (errMembership) return next(errMembership);

    // Ambil detail paket
    const { data: paket, error: errPaket } = await supabase
        .from("paket")
        .select("durasi")
        .eq("id_paket", id_paket)
        .single();

    if (errPaket) {
        return next(errPaket)
    }

    // Menambahkan 30 hari dikali durasi paket ke tanggal awal
    const akhir = new Date(tanggal_mulai);
    akhir.setDate(akhir.getDate() + paket.durasi * 30)
    const tanggal_akhir = akhir.toLocaleDateString("en-CA");

    // Insert riwayat membership
    const { data: riwayat, error: errRiwayat } = await supabase
        .from("riwayat_membership")
        .insert({
            id_membership: membership.id_membership,
            id_paket,
            tanggal_mulai,
            tanggal_akhir,
            jenis_periode: "baru",
            label_churn: null,
        })
        .select("id_riwayat, paket (harga)")
        .single();

    if (errRiwayat) return next(errRiwayat);

    // Ambil data transaksi terakhir untuk generate kode_transaksi
    const { data: latestTransaction, error: errLatestTransaction } = await supabase
        .from("transaksi")
        .select("kode_transaksi")
        .order("id_transaksi", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (errLatestTransaction) return next(errLatestTransaction);

    const latestTransactionCode = latestTransaction?.kode_transaksi ?? null;
    const transactionCode = generateTransactionCode(latestTransactionCode)

    // Insert transaksi
    const { error: errTransaksi } = await supabase
        .from("transaksi")
        .insert({
            id_kategori: 1,
            id_riwayat: riwayat.id_riwayat,
            kode_transaksi: transactionCode,
            metode_pembayaran,
            status_pembayaran,
            total_transaksi: riwayat.paket.harga,
            tanggal_transaksi: new Date().toISOString(),
            deskripsi: "Pendaftaran member baru"
        }).select().single();

    if (errTransaksi) return next(errTransaksi)

    return response(res, 201, "Member berhasil ditambahkan", null);
}

export const editMemberById = async (req, res, next) => {
    const { id: idMember } = req.params;

    // Ambil data member & riwayat terakhir beserta durasi paketnya
    const { data: member, error: errMember } = await supabase
        .from("membership")
        .select("id_membership, id_pengunjung, riwayat_membership (id_riwayat, id_paket, tanggal_mulai, paket (durasi))")
        .eq("id_membership", idMember)
        .order("tanggal_mulai", {
            referencedTable: "riwayat_membership",
            ascending: false,
        })
        .limit(1, { referencedTable: "riwayat_membership" })
        .maybeSingle();

    if (errMember) return next(errMember);

    if (!member) {
        return next(new NotFoundError("Member tidak ditemukan"));
    }

    const latestRiwayat = member.riwayat_membership?.[0] ?? null;
    const targetIdRiwayat = req.validated.id_riwayat_membership ?? latestRiwayat?.id_riwayat;

    const pengunjungData = pickDefined(req.validated, [
        "nama_pengunjung",
        "no_telp",
        "jenis_kelamin",
        "alamat_pengunjung",
    ]);

    const riwayatMembershipData = pickDefined(req.validated, [
        "tanggal_mulai",
    ]);

    // Update tabel pengunjung HANYA jika ada field-nya yang dikirim
    if (Object.keys(pengunjungData).length > 0) {
        const { error } = await supabase
            .from("pengunjung")
            .update(pengunjungData)
            .eq("id_pengunjung", member.id_pengunjung);

        if (error) return next(error);
    }

    // Update tabel riwayat_membership HANYA jika tanggal_mulai dikirim
    if (Object.keys(riwayatMembershipData).length > 0 && targetIdRiwayat) {
        const durasiPaket = latestRiwayat?.paket?.durasi;
        if (!durasiPaket) {
            return next(new NotFoundError("Paket pada riwayat membership tidak ditemukan"));
        }

        const tanggalMulai = new Date(riwayatMembershipData.tanggal_mulai);
        const tanggalMulaiFormatted = tanggalMulai.toLocaleDateString("en-CA");

        const akhir = new Date(tanggalMulai);
        akhir.setDate(akhir.getDate() + durasiPaket * 30);
        const tanggal_akhir = akhir.toLocaleDateString("en-CA");

        const { error } = await supabase
            .from("riwayat_membership")
            .update({ tanggal_mulai: tanggalMulaiFormatted, tanggal_akhir })
            .eq("id_riwayat", targetIdRiwayat);

        if (error) return next(error);
    }

    return response(res, 200, "Member berhasil diperbarui");
}

export const upgradeMembershipById = async (req, res, next) => {
    const { id_membership, status_pembayaran, metode_pembayaran } = req.validated;

    // Cek apakah member ada
    const { data: membership, error: errMembership } = await supabase
        .from("membership")
        .select("id_membership")
        .eq("id_membership", id_membership)
        .maybeSingle();

    if (errMembership) return next(errMembership);
    if (!membership) return next(new NotFoundError("Member tidak ditemukan"));

    // Ambil riwayat paket terakhir yang masih berlangsung
    const currentDate = new Date().toLocaleDateString("en-CA");
    const { data: riwayatMembership, error: errRiwayatMembership } = await supabase
        .from("riwayat_membership")
        .select("id_riwayat, tanggal_mulai, tanggal_akhir, paket(id_paket, nama_paket, durasi, harga)")
        .eq("id_membership", membership.id_membership)
        .gte("tanggal_akhir", currentDate)
        .order("tanggal_akhir", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (errRiwayatMembership) return next(errRiwayatMembership);
    if (!riwayatMembership) {
        return next(new InvariantError("Member tidak memiliki paket aktif untuk di-upgrade"));
    }

    const currentPackage = riwayatMembership.paket;
    if (currentPackage?.nama_paket === "Gym+Treadmill") {
        return next(new InvariantError("Member sudah menggunakan paket Gym+Treadmill"));
    }

    // Ambil paket Gym+Treadmill dengan durasi yang sama
    const { data: targetPaket, error: errPaket } = await supabase
        .from("paket")
        .select("id_paket, nama_paket, durasi, harga")
        .eq("nama_paket", "Gym+Treadmill")
        .eq("satuan_durasi", "Bulan")
        .eq("durasi", currentPackage.durasi)
        .maybeSingle();

    if (errPaket) return next(errPaket);
    if (!targetPaket) {
        return next(new NotFoundError("Paket untuk upgrade tidak ditemukan"));
    }

    // Hitung selisih biaya upgrade
    const selisihBiaya = Number(targetPaket.harga) - Number(currentPackage.harga);
    if (selisihBiaya < 0) {
        return next(new InvariantError("Selisih biaya upgrade tidak valid"));
    }

    // Update id_paket pada riwayat_membership aktif 
    const { data: updatedRiwayat, error: errUpdateRiwayat } = await supabase
        .from("riwayat_membership")
        .update({ id_paket: targetPaket.id_paket })
        .eq("id_riwayat", riwayatMembership.id_riwayat)
        .select("id_riwayat, id_membership, id_paket, tanggal_mulai, tanggal_akhir")
        .single();

    if (errUpdateRiwayat) return next(errUpdateRiwayat);

    // Generate kode_transaksi & catat selisih biaya ke tabel transaksi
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
            id_kategori: 9,
            id_riwayat: updatedRiwayat.id_riwayat,
            kode_transaksi,
            metode_pembayaran,
            status_pembayaran,
            total_transaksi: selisihBiaya,
            tanggal_transaksi: new Date().toISOString(),
            deskripsi: `Upgrade paket ke ${targetPaket.nama_paket} (${targetPaket.durasi} Bulan)`,
        })
        .select()
        .single();

    if (errTransaksi) return next(errTransaksi);

    return response(res, 200, "Paket membership berhasil di-upgrade", {
        riwayat: updatedRiwayat,
        transaksi,
    });
};