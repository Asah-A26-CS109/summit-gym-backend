import { Router } from "express";
import { verifyTokenOrDashboardKey } from "../../../middlewares/auth.js";
import {
    getDashboardMembership,
    getDashboardOverview,
    getDashboardVisits,
} from "../controllers/dashboard-controllers.js";

const router = Router();

/**
 * @swagger
 * /dashboard/overview:
 *   get:
 *     summary: Ambil data mentah untuk halaman Overview dashboard Streamlit
 *     description: Mengembalikan kolom yang dibutuhkan halaman Overview (`membership`, `riwayat_membership`, `transaksi`, `detail_transaksi`, `produk`, `kunjungan`) tanpa terpotong batas 1.000 baris Supabase.
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *       - dashboardKeyAuth: []
 *     responses:
 *       200:
 *         description: Data dashboard overview berhasil diambil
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
 *                   example: Data dashboard overview berhasil diambil
 *                 data:
 *                   type: object
 *                   properties:
 *                     membership:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_membership:
 *                             type: integer
 *                             example: 1
 *                     riwayat_membership:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_membership:
 *                             type: integer
 *                             example: 1
 *                           tanggal_mulai:
 *                             type: string
 *                             format: date
 *                             example: "2025-01-01"
 *                           tanggal_akhir:
 *                             type: string
 *                             format: date
 *                             example: "2025-02-01"
 *                     transaksi:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_transaksi:
 *                             type: integer
 *                             example: 1
 *                           total_transaksi:
 *                             type: number
 *                             example: 150000
 *                           status_pembayaran:
 *                             type: string
 *                             enum: [Lunas, Belum_Bayar]
 *                             example: Lunas
 *                           tanggal_transaksi:
 *                             type: string
 *                             format: date-time
 *                             example: "2025-01-01T08:00:00"
 *                           jenis_transaksi:
 *                             type: string
 *                             enum: [Pemasukan, Pengeluaran]
 *                             example: Pemasukan
 *                     detail_transaksi:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_transaksi:
 *                             type: integer
 *                             example: 1
 *                           id_produk:
 *                             type: integer
 *                             example: 9
 *                           jumlah:
 *                             type: integer
 *                             example: 2
 *                           subtotal:
 *                             type: number
 *                             example: 10000
 *                     produk:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_produk:
 *                             type: integer
 *                             example: 9
 *                           nama_produk:
 *                             type: string
 *                             example: Isoplus
 *                     kunjungan:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_kunjungan:
 *                             type: integer
 *                             example: 1
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.get("/dashboard/overview", verifyTokenOrDashboardKey, getDashboardOverview);

/**
 * @swagger
 * /dashboard/membership:
 *   get:
 *     summary: Ambil data mentah untuk halaman Membership & Churn dashboard Streamlit
 *     description: Mengembalikan kolom yang dibutuhkan halaman Membership (`riwayat_membership` termasuk `jenis_periode` & `label_churn`, `paket`, `membership`, `pengunjung`, `kunjungan`).
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *       - dashboardKeyAuth: []
 *     responses:
 *       200:
 *         description: Data dashboard membership berhasil diambil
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
 *                   example: Data dashboard membership berhasil diambil
 *                 data:
 *                   type: object
 *                   properties:
 *                     riwayat_membership:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_riwayat:
 *                             type: integer
 *                             example: 1
 *                           id_membership:
 *                             type: integer
 *                             example: 1
 *                           id_paket:
 *                             type: integer
 *                             example: 4
 *                           tanggal_mulai:
 *                             type: string
 *                             format: date
 *                             example: "2025-01-01"
 *                           tanggal_akhir:
 *                             type: string
 *                             format: date
 *                             example: "2025-02-01"
 *                           jenis_periode:
 *                             type: string
 *                             enum: [baru, perpanjangan, reaktivasi]
 *                             example: baru
 *                           label_churn:
 *                             type: integer
 *                             nullable: true
 *                             enum: [0, 1]
 *                             example: 0
 *                     paket:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_paket:
 *                             type: integer
 *                             example: 4
 *                           nama_paket:
 *                             type: string
 *                             example: Gym+Treadmill
 *                           durasi:
 *                             type: integer
 *                             example: 1
 *                           satuan_durasi:
 *                             type: string
 *                             example: Bulan
 *                           harga:
 *                             type: number
 *                             example: 150000
 *                     membership:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_membership:
 *                             type: integer
 *                             example: 1
 *                           id_pengunjung:
 *                             type: integer
 *                             example: 1
 *                     pengunjung:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_pengunjung:
 *                             type: integer
 *                             example: 1
 *                           nama_pengunjung:
 *                             type: string
 *                             example: Budi Santoso
 *                     kunjungan:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_riwayat:
 *                             type: integer
 *                             nullable: true
 *                             example: 1
 *                           tanggal_kunjungan:
 *                             type: string
 *                             format: date
 *                             example: "2025-01-03"
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.get("/dashboard/membership", verifyTokenOrDashboardKey, getDashboardMembership);

/**
 * @swagger
 * /dashboard/visits:
 *   get:
 *     summary: Ambil data mentah untuk halaman Kunjungan dashboard Streamlit
 *     description: Mengembalikan kolom yang dibutuhkan halaman Kunjungan (`kunjungan`).
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *       - dashboardKeyAuth: []
 *     responses:
 *       200:
 *         description: Data dashboard kunjungan berhasil diambil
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
 *                   example: Data dashboard kunjungan berhasil diambil
 *                 data:
 *                   type: object
 *                   properties:
 *                     kunjungan:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_kunjungan:
 *                             type: integer
 *                             example: 1
 *                           id_pengunjung:
 *                             type: integer
 *                             example: 1
 *                           id_riwayat:
 *                             type: integer
 *                             nullable: true
 *                             example: 1
 *                           tanggal_kunjungan:
 *                             type: string
 *                             format: date
 *                             example: "2025-01-03"
 *                           status_pengunjung:
 *                             type: string
 *                             enum: [Membership, Non-Membership]
 *                             example: Membership
 *                           waktu_check_in:
 *                             type: string
 *                             example: "09:15:00"
 *                           waktu_check_out:
 *                             type: string
 *                             nullable: true
 *                             example: "10:45:00"
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.get("/dashboard/visits", verifyTokenOrDashboardKey, getDashboardVisits);

export default router;
