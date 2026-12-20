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

const SUMMARY_BATCH_SIZE = 1000;

const fetchTransactionSummary = async () => {
    // 1. Ambil total baris transaksi (head-only) & daftar kategori (tabel sangat kecil) secara paralel
    const [countResult, categoriesResult] = await Promise.all([
        supabase.from("transaksi").select("id_transaksi", { count: "exact", head: true }),
        supabase.from("kategori_transaksi").select("id_kategori, jenis_transaksi"),
    ]);

    if (countResult.error) throw countResult.error;
    if (categoriesResult.error) throw categoriesResult.error;

    const totalRows = countResult.count ?? 0;
    const categoryTypeMap = new Map(
        (categoriesResult.data ?? []).map((c) => [c.id_kategori, c.jenis_transaksi])
    );

    const summary = {
        total_pemasukan: 0,
        total_pengeluaran: 0,
        jumlah_transaksi: totalRows,
        belum_lunas: 0,
    };

    if (totalRows === 0) return summary;

    // 2. Tarik seluruh batch (hanya 3 kolom ringan tanpa join) secara paralel
    const totalBatches = Math.ceil(totalRows / SUMMARY_BATCH_SIZE);
    const batchPromises = [];
    for (let i = 0; i < totalBatches; i += 1) {
        const from = i * SUMMARY_BATCH_SIZE;
        const to = from + SUMMARY_BATCH_SIZE - 1;
        batchPromises.push(
            supabase
                .from("transaksi")
                .select("total_transaksi, status_pembayaran, id_kategori")
                .range(from, to)
        );
    }

    const batchResults = await Promise.all(batchPromises);
    for (const batch of batchResults) {
        if (batch.error) throw batch.error;
        for (const trx of batch.data ?? []) {
            const nominal = Number(trx.total_transaksi ?? 0);
            const jenisTrx = categoryTypeMap.get(trx.id_kategori);
            if (jenisTrx === "Pemasukan") {
                summary.total_pemasukan += nominal;
            } else if (jenisTrx === "Pengeluaran") {
                summary.total_pengeluaran += nominal;
            }

            if (trx.status_pembayaran === "Belum_Bayar") {
                summary.belum_lunas += 1;
            }
        }
    }

    return summary;
};

export const getAllTransactions = async (req, res, next) => {
    try {
        const { jenis, status_pembayaran, tanggal_mulai, tanggal_akhir, search, page } =
            req.validated;

        const limit = 8;
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit - 1;

        // 1. Query ringan untuk 4 summary card (seluruh data transaksi tanpa terpotong 1.000 baris)
        const summaryPromise = fetchTransactionSummary();

        // 2. Jika ada filter search, cari id_kategori yang cocok (tabel kategori sangat kecil)
        let matchingCategoryIds = [];
        if (search && search.trim()) {
            const keyword = search.trim();
            const { data: matchedCategories, error: errCat } = await supabase
                .from("kategori_transaksi")
                .select("id_kategori")
                .ilike("nama_kategori", `%${keyword}%`);

            if (errCat) return next(errCat);
            matchingCategoryIds = (matchedCategories ?? []).map((c) => c.id_kategori);
        }

        // 3. Query utama dengan filter & pagination langsung di SQL (hanya join 8 baris!)
        const normalizedJenis = jenis?.toLowerCase().trim();
        const filterByJenisTransaksi =
            normalizedJenis === "pemasukan"
                ? "Pemasukan"
                : normalizedJenis === "pengeluaran"
                  ? "Pengeluaran"
                  : null;

        const kategoriSelect = filterByJenisTransaksi
            ? "kategori_transaksi!inner (nama_kategori, jenis_transaksi)"
            : "kategori_transaksi (nama_kategori, jenis_transaksi)";

        let listQuery = supabase
            .from("transaksi")
            .select(
                `id_transaksi, id_kategori, id_kunjungan, id_riwayat, kode_transaksi, total_transaksi, metode_pembayaran, status_pembayaran, tanggal_transaksi, deskripsi, ${kategoriSelect}, detail_transaksi (id_detail_transaksi, id_produk, jumlah_item, harga_satuan, subtotal, produk (nama_produk)), kunjungan (id_kunjungan, waktu_check_in, status_pengunjung, pengunjung (nama_pengunjung), riwayat_membership (membership (pengunjung (nama_pengunjung)))), riwayat_membership (membership (pengunjung (nama_pengunjung)))`,
                { count: "exact" }
            )
            .order("tanggal_transaksi", { ascending: false })
            .order("id_transaksi", { ascending: false });

        if (filterByJenisTransaksi) {
            listQuery = listQuery.eq("kategori_transaksi.jenis_transaksi", filterByJenisTransaksi);
        } else if (normalizedJenis === "belum_bayar" || normalizedJenis === "belum lunas") {
            listQuery = listQuery.eq("status_pembayaran", "Belum_Bayar");
        }

        if (status_pembayaran) {
            const normalizedStatus = status_pembayaran.toLowerCase().trim();
            if (normalizedStatus === "lunas") {
                listQuery = listQuery.eq("status_pembayaran", "Lunas");
            } else if (
                normalizedStatus === "belum_bayar" ||
                normalizedStatus === "belum bayar" ||
                normalizedStatus === "belum lunas"
            ) {
                listQuery = listQuery.eq("status_pembayaran", "Belum_Bayar");
            }
        }

        if (tanggal_mulai) {
            const startStr = new Date(tanggal_mulai).toLocaleDateString("en-CA");
            listQuery = listQuery.gte("tanggal_transaksi", `${startStr}T00:00:00`);
        }

        if (tanggal_akhir) {
            const endStr = new Date(tanggal_akhir).toLocaleDateString("en-CA");
            listQuery = listQuery.lte("tanggal_transaksi", `${endStr}T23:59:59.999`);
        }

        if (search && search.trim()) {
            const keyword = search.trim();
            const orFilters = [
                `deskripsi.ilike.%${keyword}%`,
                `kode_transaksi.ilike.%${keyword}%`,
            ];
            if (matchingCategoryIds.length > 0) {
                orFilters.push(`id_kategori.in.(${matchingCategoryIds.join(",")})`);
            }
            listQuery = listQuery.or(orFilters.join(","));
        }

        listQuery = listQuery.range(startIndex, endIndex);

        const [summary, listResult] = await Promise.all([summaryPromise, listQuery]);

        if (listResult.error) return next(listResult.error);

        const paginatedTransactions = (listResult.data ?? []).map((item) => {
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
                ? String(kunjungan.waktu_check_in).slice(0, 5)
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

        const totalData = listResult.count ?? 0;
        const totalPages = Math.ceil(totalData / limit);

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
    } catch (err) {
        return next(err);
    }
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
