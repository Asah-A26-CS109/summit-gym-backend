import { Router } from "express";
import validate from "../../../middlewares/validate.js";
import verifyToken from "../../../middlewares/auth.js";
import {
    addNewExpense,
    addNewIncome,
    getAllTransactions,
    getTransactionCategories,
    updateTransactionPaymentStatus,
} from "../controllerrs/transaction-controllers.js";
import {
    getTransactionCategoriesQuerySchema,
    getTransactionsQuerySchema,
    postExpensePayloadSchema,
    postIncomePayloadSchema,
} from "../validators/index.js";

const router = Router();

/**
 * @swagger
 * /transactions:
 *   get:
 *     summary: Ambil seluruh data transaksi & ringkasan keuangan (card atas)
 *     description: Mengembalikan 4 ringkasan card keuangan (Total Pemasukan, Total Pengeluaran, Jumlah Transaksi, Belum Lunas) beserta daftar transaksi per halaman (8 data per halaman). Mendukung filter tab jenis/status, rentang tanggal, dan pencarian deskripsi/kategori.
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Nomor halaman pagination (8 data per halaman)
 *         example: 1
 *       - in: query
 *         name: jenis
 *         schema:
 *           type: string
 *           enum: [Semua, Pemasukan, Pengeluaran, Belum_Bayar, Belum Lunas]
 *         description: Filter tab transaksi (kosongkan atau isi "Semua" untuk seluruh transaksi)
 *         example: Pemasukan
 *       - in: query
 *         name: status_pembayaran
 *         schema:
 *           type: string
 *           enum: [Lunas, Belum_Bayar, Belum Bayar, Belum Lunas]
 *         description: Filter berdasarkan status pembayaran transaksi
 *         example: Lunas
 *       - in: query
 *         name: tanggal_mulai
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter tanggal awal transaksi (YYYY-MM-DD)
 *         example: "2026-12-01"
 *       - in: query
 *         name: tanggal_akhir
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter tanggal akhir transaksi (YYYY-MM-DD)
 *         example: "2026-12-31"
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Cari berdasarkan deskripsi, nama kategori, atau kode transaksi
 *         example: Penjualan
 *     responses:
 *       200:
 *         description: Data seluruh transaksi berhasil diambil
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Data seluruh transaksi berhasil diambil
 *                 data:
 *                   type: object
 *                   properties:
 *                     summary:
 *                       type: object
 *                       properties:
 *                         total_pemasukan:
 *                           type: number
 *                           example: 620000
 *                         total_pengeluaran:
 *                           type: number
 *                           example: 540000
 *                         jumlah_transaksi:
 *                           type: integer
 *                           example: 8
 *                         belum_lunas:
 *                           type: integer
 *                           example: 1
 *                     transactions:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_transaksi:
 *                             type: integer
 *                             example: 1
 *                           kode_transaksi:
 *                             type: string
 *                             example: TRX-0001
 *                           tanggal_transaksi:
 *                             type: string
 *                             format: date-time
 *                             example: "2026-12-08T08:30:00.000Z"
 *                           deskripsi:
 *                             type: string
 *                             example: Pembelian minuman & camilan oleh pengunjung
 *                           id_kategori:
 *                             type: integer
 *                             example: 2
 *                           nama_kategori:
 *                             type: string
 *                             example: Penjualan Produk
 *                           jenis_transaksi:
 *                             type: string
 *                             enum: [Pemasukan, Pengeluaran]
 *                             example: Pemasukan
 *                           metode_pembayaran:
 *                             type: string
 *                             enum: [Cash, Transfer, QRIS]
 *                             example: Cash
 *                           status_pembayaran:
 *                             type: string
 *                             enum: [Lunas, Belum Bayar]
 *                             example: Lunas
 *                           total_transaksi:
 *                             type: number
 *                             example: 35000
 *                           pengunjung:
 *                             type: object
 *                             nullable: true
 *                             properties:
 *                               id_kunjungan:
 *                                 type: integer
 *                                 nullable: true
 *                                 example: 12
 *                               nama:
 *                                 type: string
 *                                 nullable: true
 *                                 example: Budi Santoso
 *                               waktu_check_in:
 *                                 type: string
 *                                 nullable: true
 *                                 example: "09:15 WIB"
 *                               status_membership:
 *                                 type: string
 *                                 nullable: true
 *                                 enum: [Membership, Non-Membership]
 *                                 example: Membership
 *                           detail_transaksi:
 *                             type: array
 *                             items:
 *                               type: object
 *                               properties:
 *                                 id_detail_transaksi:
 *                                   type: integer
 *                                   example: 1
 *                                 id_produk:
 *                                   type: integer
 *                                   example: 1
 *                                 nama_produk:
 *                                   type: string
 *                                   example: Air Mineral 600ml
 *                                 jumlah_item:
 *                                   type: integer
 *                                   example: 2
 *                                 harga_satuan:
 *                                   type: number
 *                                   example: 5000
 *                                 subtotal:
 *                                   type: number
 *                                   example: 10000
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         page:
 *                           type: integer
 *                           example: 1
 *                         limit:
 *                           type: integer
 *                           example: 8
 *                         total_data:
 *                           type: integer
 *                           example: 8
 *                         total_pages:
 *                           type: integer
 *                           example: 1
 *       400:
 *         description: Query parameter tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.get("/transactions", verifyToken, validate(getTransactionsQuerySchema, "query"), getAllTransactions);

/**
 * @swagger
 * /transactions/income:
 *   post:
 *     summary: Catat transaksi pemasukan penjualan produk
 *     description: Mencatat transaksi pemasukan khusus penjualan produk F&B (`id_kategori` harus `3` dan `id_kunjungan` wajib). `total_transaksi` dihitung otomatis dari harga produk di database, dicatat ke `detail_transaksi`, dan stok produk otomatis dikurangi.
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - id_kategori
 *               - id_kunjungan
 *               - metode_pembayaran
 *               - status_pembayaran
 *               - tanggal_transaksi
 *               - item_penjualan
 *             properties:
 *               id_kategori:
 *                 type: integer
 *                 enum: [3]
 *                 description: Wajib bernilai 3 (Penjualan Produk)
 *                 example: 3
 *               id_kunjungan:
 *                 type: integer
 *                 description: Wajib; ID kunjungan pembeli
 *                 example: 1
 *               metode_pembayaran:
 *                 type: string
 *                 enum: [Cash, Transfer, QRIS]
 *                 example: Cash
 *               status_pembayaran:
 *                 type: string
 *                 enum: [Belum_Bayar, Lunas]
 *                 example: Lunas
 *               tanggal_transaksi:
 *                 type: string
 *                 format: date-time
 *                 example: "2026-12-08T10:00:00.000Z"
 *               deskripsi:
 *                 type: string
 *                 example: Pembelian minuman pengunjung
 *               item_penjualan:
 *                 type: array
 *                 minItems: 1
 *                 items:
 *                   type: object
 *                   required: [id_produk, jumlah_item]
 *                   properties:
 *                     id_produk:
 *                       type: integer
 *                       example: 1
 *                     jumlah_item:
 *                       type: integer
 *                       minimum: 1
 *                       example: 2
 *     responses:
 *       201:
 *         description: Pemasukan baru berhasil ditambahkan
 *       400:
 *         description: Payload tidak valid atau stok produk tidak mencukupi
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Produk tidak ditemukan
 */
router.post("/transactions/income", verifyToken, validate(postIncomePayloadSchema), addNewIncome);

/**
 * @swagger
 * /transactions/expense:
 *   post:
 *     summary: Catat transaksi pengeluaran baru
 *     description: Mencatat transaksi pengeluaran operasional Summit Gym.
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - id_kategori
 *               - metode_pembayaran
 *               - total_transaksi
 *               - status_pembayaran
 *               - tanggal_transaksi
 *             properties:
 *               id_kategori:
 *                 type: integer
 *                 example: 3
 *               metode_pembayaran:
 *                 type: string
 *                 enum: [Cash, Transfer, QRIS]
 *                 example: Transfer
 *               total_transaksi:
 *                 type: number
 *                 example: 150000
 *               status_pembayaran:
 *                 type: string
 *                 enum: [Belum_Bayar, Lunas]
 *                 example: Lunas
 *               tanggal_transaksi:
 *                 type: string
 *                 format: date-time
 *                 example: "2026-12-08T10:00:00.000Z"
 *               deskripsi:
 *                 type: string
 *                 example: Pembelian stok air mineral galon
 *     responses:
 *       201:
 *         description: Pengeluaran baru berhasil ditambahkan
 *       400:
 *         description: Payload tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.post("/transactions/expense", verifyToken, validate(postExpensePayloadSchema), addNewExpense);

/**
 * @swagger
 * /transactions/categories:
 *   get:
 *     summary: Ambil daftar kategori transaksi
 *     description: Mengembalikan daftar kategori transaksi dari tabel `kategori_transaksi`. Dapat difilter berdasarkan `jenis` (`Pemasukan` atau `Pengeluaran`), misalnya untuk dropdown kategori pada form tambah pengeluaran.
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: jenis
 *         schema:
 *           type: string
 *           enum: [Pemasukan, Pengeluaran]
 *         description: Filter kategori berdasarkan jenis transaksi
 *         example: Pengeluaran
 *     responses:
 *       200:
 *         description: Daftar kategori transaksi berhasil diambil
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Daftar kategori transaksi berhasil diambil
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id_kategori:
 *                         type: integer
 *                         example: 4
 *                       nama_kategori:
 *                         type: string
 *                         example: Listrik & Air
 *                       jenis_transaksi:
 *                         type: string
 *                         enum: [Pemasukan, Pengeluaran]
 *                         example: Pengeluaran
 *       400:
 *         description: Query parameter tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.get(
    "/transactions/categories",
    verifyToken,
    validate(getTransactionCategoriesQuerySchema, "query"),
    getTransactionCategories
);

/**
 * @swagger
 * /transactions/{id}/payment-status:
 *   patch:
 *     summary: Lunasi transaksi yang belum dibayar
 *     description: Memperbarui `status_pembayaran` transaksi dari `Belum_Bayar` menjadi `Lunas` tanpa perlu mengirim request body.
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID transaksi yang akan dilunasi
 *         example: 1
 *     responses:
 *       200:
 *         description: Transaksi berhasil dilunasi
 *       400:
 *         description: Transaksi sudah berstatus Lunas
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Transaksi tidak ditemukan
 */
router.patch(
    "/transactions/:id/payment-status",
    verifyToken,
    updateTransactionPaymentStatus
);

export default router;
