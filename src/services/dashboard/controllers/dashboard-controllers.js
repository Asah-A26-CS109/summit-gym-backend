import { supabase } from "../../../config/db.js";
import response from "../../../utils/response.js";

const BATCH_SIZE = 1000;

/**
 * Mengambil seluruh baris dari tabel Supabase melewati batas default 1.000 baris.
 */
const fetchAllRows = async (table, columns, orderColumn) => {
    const allRows = [];
    let from = 0;

    while (true) {
        let query = supabase
            .from(table)
            .select(columns)
            .range(from, from + BATCH_SIZE - 1);

        if (orderColumn) {
            query = query.order(orderColumn, { ascending: true });
        }

        const { data, error } = await query;
        if (error) throw error;

        if (!data || data.length === 0) break;

        allRows.push(...data);

        if (data.length < BATCH_SIZE) break;
        from += BATCH_SIZE;
    }

    return allRows;
};

export const getDashboardOverview = async (req, res, next) => {
    try {
        const [membership, riwayat_membership, transaksi, detail_transaksi, produk, kunjungan] =
            await Promise.all([
                fetchAllRows("membership", "id_membership", "id_membership"),
                fetchAllRows(
                    "riwayat_membership",
                    "id_membership, tanggal_mulai, tanggal_akhir",
                    "id_riwayat"
                ),
                fetchAllRows(
                    "transaksi",
                    "id_transaksi, total_transaksi, status_pembayaran, tanggal_transaksi, kategori_transaksi (jenis_transaksi)",
                    "id_transaksi"
                ),
                fetchAllRows(
                    "detail_transaksi",
                    "id_transaksi, id_produk, jumlah_item, subtotal",
                    "id_detail_transaksi"
                ),
                fetchAllRows("produk", "id_produk, nama_produk", "id_produk"),
                fetchAllRows("kunjungan", "id_kunjungan", "id_kunjungan"),
            ]);

        return response(res, 200, "Data dashboard overview berhasil diambil", {
            membership,
            riwayat_membership,
            transaksi: transaksi.map((t) => ({
                id_transaksi: t.id_transaksi,
                total_transaksi: Number(t.total_transaksi ?? 0),
                status_pembayaran: t.status_pembayaran,
                tanggal_transaksi: t.tanggal_transaksi,
                jenis_transaksi: t.kategori_transaksi?.jenis_transaksi ?? null,
            })),
            detail_transaksi: detail_transaksi.map((d) => ({
                id_transaksi: d.id_transaksi,
                id_produk: d.id_produk,
                jumlah: d.jumlah_item,
                subtotal: Number(d.subtotal ?? 0),
            })),
            produk,
            kunjungan,
        });
    } catch (err) {
        return next(err);
    }
};

export const getDashboardMembership = async (req, res, next) => {
    try {
        const [riwayat_membership, paket, membership, pengunjung, kunjungan] = await Promise.all([
            fetchAllRows(
                "riwayat_membership",
                "id_riwayat, id_membership, id_paket, tanggal_mulai, tanggal_akhir, jenis_periode, label_churn",
                "id_riwayat"
            ),
            fetchAllRows("paket", "id_paket, nama_paket, durasi, satuan_durasi, harga", "id_paket"),
            fetchAllRows("membership", "id_membership, id_pengunjung", "id_membership"),
            fetchAllRows("pengunjung", "id_pengunjung, nama_pengunjung", "id_pengunjung"),
            fetchAllRows("kunjungan", "id_riwayat, tanggal_kunjungan", "id_kunjungan"),
        ]);

        return response(res, 200, "Data dashboard membership berhasil diambil", {
            riwayat_membership,
            paket: paket.map((p) => ({
                ...p,
                harga: Number(p.harga ?? 0),
            })),
            membership,
            pengunjung,
            kunjungan,
        });
    } catch (err) {
        return next(err);
    }
};

export const getDashboardVisits = async (req, res, next) => {
    try {
        const kunjungan = await fetchAllRows(
            "kunjungan",
            "id_kunjungan, id_pengunjung, id_riwayat, tanggal_kunjungan, status_pengunjung, waktu_check_in, waktu_check_out",
            "id_kunjungan"
        );

        return response(res, 200, "Data dashboard kunjungan berhasil diambil", {
            kunjungan,
        });
    } catch (err) {
        return next(err);
    }
};
