import { supabase } from "../../../config/db.js";
import InvariantError from "../../../exceptions/invariant-error.js";
import NotFoundError from "../../../exceptions/not-found-error.js";
import response from "../../../utils/response.js";
import generateTransactionCode from "../../../utils/transaction-code.js";

const getNextTransactionCode = async () => {
    const { data: latestTransaction, error } = await supabase
        .from("transaksi")
        .select("kode_transaksi")
        .order("id_transaksi", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (error) throw error;

    return generateTransactionCode(latestTransaction?.kode_transaksi ?? null);
};

export const getAllTransactions = async (req, res, next) => {
    const { jenis, status_pembayaran, tanggal_mulai, tanggal_akhir, search, page } = req.validated;

    const { data, error } = await supabase
        .from("transaksi")
        .select(
            "id_transaksi, id_kategori, id_kunjungan, id_riwayat, kode_transaksi, total_transaksi, metode_pembayaran, status_pembayaran, tanggal_transaksi, deskripsi, kategori_transaksi (nama_kategori, jenis_transaksi), detail_transaksi (id_detail_transaksi, id_produk, jumlah_item, harga_satuan, subtotal, produk (nama_produk)), kunjungan (id_kunjungan, waktu_check_in, status_pengunjung, pengunjung (nama_pengunjung), riwayat_membership (membership (pengunjung (nama_pengunjung)))), riwayat_membership (membership (pengunjung (nama_pengunjung)))"
        )
        .order("tanggal_transaksi", { ascending: false })
        .order("id_transaksi", { ascending: false });

    if (error) return next(error);

    const allTransactions = data.map((item) => {
        const kunjungan = item.kunjungan ?? null;
        const namaDariKunjungan =
            kunjungan?.pengunjung?.nama_pengunjung ??
            kunjungan?.riwayat_membership?.membership?.pengunjung?.nama_pengunjung ??
            null;
        const namaDariRiwayat =
            item.riwayat_membership?.membership?.pengunjung?.nama_pengunjung ?? null;
        const namaPengunjung = namaDariKunjungan ?? namaDariRiwayat;
        const statusMembership =
            kunjungan?.status_pengunjung ?? (item.id_riwayat ? "Membership" : null);
        const waktuCheckIn = kunjungan?.waktu_check_in
            ? `${String(kunjungan.waktu_check_in).slice(0, 5)} WIB`
            : null;
        const hasPengunjung = Boolean(kunjungan || item.id_riwayat);

        return {
            id_transaksi: item.id_transaksi,
            kode_transaksi: item.kode_transaksi,
            tanggal_transaksi: item.tanggal_transaksi,
            deskripsi: item.deskripsi ?? null,
            id_kategori: item.id_kategori,
            nama_kategori: item.kategori_transaksi?.nama_kategori ?? null,
            jenis_transaksi: item.kategori_transaksi?.jenis_transaksi ?? null,
            metode_pembayaran: item.metode_pembayaran,
            status_pembayaran: item.status_pembayaran
                ? item.status_pembayaran.replace(/_/g, " ")
                : null,
            total_transaksi: Number(item.total_transaksi ?? 0),
            pengunjung: hasPengunjung
                ? {
                      id_kunjungan: item.id_kunjungan ?? null,
                      nama: namaPengunjung,
                      waktu_check_in: waktuCheckIn,
                      status_membership: statusMembership,
                  }
                : null,
            detail_transaksi: (item.detail_transaksi ?? []).map((d) => ({
                id_detail_transaksi: d.id_detail_transaksi,
                id_produk: d.id_produk,
                nama_produk: d.produk?.nama_produk ?? null,
                jumlah_item: d.jumlah_item,
                harga_satuan: Number(d.harga_satuan),
                subtotal: Number(d.subtotal),
            })),
        };
    });

    // Hitung 4 summary card dari seluruh transaksi (sebelum filter tab/search)
    const summary = {
        total_pemasukan: 0,
        total_pengeluaran: 0,
        jumlah_transaksi: allTransactions.length,
        belum_lunas: 0,
    };

    for (const trx of allTransactions) {
        if (trx.jenis_transaksi === "Pemasukan") {
            summary.total_pemasukan += trx.total_transaksi;
        } else if (trx.jenis_transaksi === "Pengeluaran") {
            summary.total_pengeluaran += trx.total_transaksi;
        }

        if (trx.status_pembayaran === "Belum Bayar") {
            summary.belum_lunas += 1;
        }
    }

    let filtered = allTransactions;

    // Filter tab: Semua | Pemasukan | Pengeluaran | Belum_Bayar (Belum Lunas)
    if (jenis) {
        const normalized = jenis.toLowerCase().trim();
        if (normalized === "pemasukan") {
            filtered = filtered.filter((t) => t.jenis_transaksi === "Pemasukan");
        } else if (normalized === "pengeluaran") {
            filtered = filtered.filter((t) => t.jenis_transaksi === "Pengeluaran");
        } else if (normalized === "belum_bayar" || normalized === "belum bayar" || normalized === "belum lunas") {
            filtered = filtered.filter((t) => t.status_pembayaran === "Belum Bayar");
        }
    }

    // Filter status pembayaran: Lunas | Belum_Bayar (Belum Bayar / Belum Lunas)
    if (status_pembayaran) {
        const normalizedStatus = status_pembayaran.toLowerCase().trim();
        if (normalizedStatus === "lunas") {
            filtered = filtered.filter((t) => t.status_pembayaran === "Lunas");
        } else if (
            normalizedStatus === "belum_bayar" ||
            normalizedStatus === "belum bayar" ||
            normalizedStatus === "belum lunas"
        ) {
            filtered = filtered.filter((t) => t.status_pembayaran === "Belum Bayar");
        }
    }

    // Filter rentang tanggal (berdasarkan YYYY-MM-DD)
    if (tanggal_mulai) {
        const startStr = new Date(tanggal_mulai).toLocaleDateString("en-CA");
        filtered = filtered.filter(
            (t) => t.tanggal_transaksi && String(t.tanggal_transaksi).slice(0, 10) >= startStr
        );
    }

    if (tanggal_akhir) {
        const endStr = new Date(tanggal_akhir).toLocaleDateString("en-CA");
        filtered = filtered.filter(
            (t) => t.tanggal_transaksi && String(t.tanggal_transaksi).slice(0, 10) <= endStr
        );
    }

    // Filter pencarian deskripsi, nama kategori, atau kode transaksi
    if (search) {
        const keyword = search.toLowerCase().trim();
        filtered = filtered.filter(
            (t) =>
                t.deskripsi?.toLowerCase().includes(keyword) ||
                t.nama_kategori?.toLowerCase().includes(keyword) ||
                t.kode_transaksi?.toLowerCase().includes(keyword)
        );
    }

    // Pagination (8 per halaman)
    const limit = 8;
    const totalData = filtered.length;
    const totalPages = Math.ceil(totalData / limit);
    const startIndex = (page - 1) * limit;
    const paginatedTransactions = filtered.slice(startIndex, startIndex + limit);

    return response(res, 200, "Data seluruh transaksi berhasil diambil", {
        summary,
        transactions: paginatedTransactions,
        pagination: {
            page,
            limit,
            total_data: totalData,
            total_pages: totalPages,
        },
    });
};

export const addNewIncome = async (req, res, next) => {
    try {
        const {
            id_kategori,
            id_kunjungan,
            metode_pembayaran,
            status_pembayaran,
            tanggal_transaksi,
            deskripsi,
            item_penjualan,
        } = req.validated;

        const detailRows = [];
        const stockUpdates = [];

        const productIds = [...new Set(item_penjualan.map((i) => i.id_produk))];

        const { data: products, error: errProducts } = await supabase
            .from("produk")
            .select("id_produk, nama_produk, harga_produk, stok")
            .in("id_produk", productIds);

        if (errProducts) return next(errProducts);

        const productMap = new Map(products.map((p) => [p.id_produk, p]));

        // Hitung total jumlah per produk untuk validasi stok (jika ada id_produk duplikat di payload)
        const requestedQtyMap = new Map();
        for (const item of item_penjualan) {
            const product = productMap.get(item.id_produk);
            if (!product) {
                return next(new NotFoundError(`Produk dengan ID ${item.id_produk} tidak ditemukan`));
            }

            const prevQty = requestedQtyMap.get(item.id_produk) ?? 0;
            const newQty = prevQty + item.jumlah_item;
            if (newQty > product.stok) {
                return next(
                    new InvariantError(
                        `Stok produk "${product.nama_produk}" tidak mencukupi (tersedia: ${product.stok})`
                    )
                );
            }
            requestedQtyMap.set(item.id_produk, newQty);

            const hargaSatuan = Number(product.harga_produk);
            const subtotal = hargaSatuan * item.jumlah_item;

            detailRows.push({
                id_produk: item.id_produk,
                jumlah_item: item.jumlah_item,
                harga_satuan: hargaSatuan,
                subtotal,
            });
        }

        const totalTransaksi = detailRows.reduce((sum, row) => sum + row.subtotal, 0);

        for (const [id_produk, qty] of requestedQtyMap.entries()) {
            const product = productMap.get(id_produk);
            stockUpdates.push({
                id_produk,
                stok: product.stok - qty,
            });
        }

        const kode_transaksi = await getNextTransactionCode();

        const { data: transaction, error: errTransaction } = await supabase
            .from("transaksi")
            .insert({
                id_kategori,
                id_kunjungan,
                kode_transaksi,
                total_transaksi: totalTransaksi,
                metode_pembayaran,
                status_pembayaran,
                tanggal_transaksi,
                deskripsi: deskripsi ?? null,
            })
            .select()
            .single();

        if (errTransaction) return next(errTransaction);

        const payloadDetails = detailRows.map((row) => ({
            ...row,
            id_transaksi: transaction.id_transaksi,
        }));

        const { data: details, error: errDetails } = await supabase
            .from("detail_transaksi")
            .insert(payloadDetails)
            .select();

        if (errDetails) return next(errDetails);

        // Kurangi stok masing-masing produk yang terjual
        for (const update of stockUpdates) {
            const { error: errStock } = await supabase
                .from("produk")
                .update({ stok: update.stok })
                .eq("id_produk", update.id_produk);

            if (errStock) return next(errStock);
        }

        return response(res, 201, "Pemasukan baru berhasil ditambahkan", {
            ...transaction,
            detail_transaksi: details,
        });
    } catch (err) {
        return next(err);
    }
};

export const addNewExpense = async (req, res, next) => {
    try {
        const kode_transaksi = await getNextTransactionCode();

        const { data: transaction, error: errTransaction } = await supabase
            .from("transaksi")
            .insert({
                ...req.validated,
                kode_transaksi,
            })
            .select()
            .single();

        if (errTransaction) return next(errTransaction);

        return response(res, 201, "Pengeluaran baru berhasil ditambahkan", transaction);
    } catch (err) {
        return next(err);
    }
};

export const getTransactionCategories = async (req, res, next) => {
    try {
        const { jenis } = req.validated;

        let query = supabase
            .from("kategori_transaksi")
            .select("id_kategori, nama_kategori, jenis_transaksi")
            .order("id_kategori", { ascending: true });

        if (jenis) {
            const normalizedJenis =
                jenis.toLowerCase().trim() === "pemasukan" ? "Pemasukan" : "Pengeluaran";
            query = query.eq("jenis_transaksi", normalizedJenis);
        }

        const { data, error } = await query;

        if (error) return next(error);

        return response(res, 200, "Daftar kategori transaksi berhasil diambil", data);
    } catch (err) {
        return next(err);
    }
};

export const updateTransactionPaymentStatus = async (req, res, next) => {
    try {
        const { id } = req.params;

        const { data: existingTransaction, error: errFind } = await supabase
            .from("transaksi")
            .select("id_transaksi, status_pembayaran")
            .eq("id_transaksi", id)
            .maybeSingle();

        if (errFind) return next(errFind);
        if (!existingTransaction) {
            return next(new NotFoundError("Transaksi tidak ditemukan"));
        }

        if (existingTransaction.status_pembayaran === "Lunas") {
            return next(new InvariantError("Transaksi sudah berstatus Lunas"));
        }

        const { data: updatedTransaction, error: errUpdate } = await supabase
            .from("transaksi")
            .update({ status_pembayaran: "Lunas" })
            .eq("id_transaksi", id)
            .select()
            .single();

        if (errUpdate) return next(errUpdate);

        return response(res, 200, "Transaksi berhasil dilunasi", updatedTransaction);
    } catch (err) {
        return next(err);
    }
};
