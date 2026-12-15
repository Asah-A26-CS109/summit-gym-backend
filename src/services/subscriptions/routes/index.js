import { Router } from "express";
import verifyToken from "../../../middlewares/auth.js";
import validate from "../../../middlewares/validate.js";
import {
    getAllSubscriptions,
    renewSubscription,
} from "../controllers/subscription-controllers.js";
import { getSubscriptionsQuerySchema, postSubscriptionPayloadSchema } from "../validators/schema.js";

const router = Router();

/**
 * @swagger
 * /subscriptions:
 *   get:
 *     summary: Ambil data langganan member & ringkasan status (card atas)
 *     description: Mengembalikan ringkasan jumlah membership (Aktif, Segera Berakhir, Kadaluwarsa, Perlu Perpanjangan) beserta daftar langganan member. Mendukung filter tab status dan pencarian nama member.
 *     tags: [Subscriptions]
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
 *         name: status
 *         schema:
 *           type: string
 *           enum: [perlu_perpanjangan, semua, aktif, segera_berakhir, kadaluwarsa]
 *         description: Filter tab status langganan (kosongkan atau isi "semua" untuk menampilkan seluruh member)
 *         example: perlu_perpanjangan
 *       - in: query
 *         name: nama
 *         schema:
 *           type: string
 *         description: Cari berdasarkan nama member (case-insensitive)
 *         example: Rizky
 *     responses:
 *       200:
 *         description: Data langganan berhasil diambil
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
 *                   example: Data langganan berhasil diambil
 *                 data:
 *                   type: object
 *                   properties:
 *                     summary:
 *                       type: object
 *                       properties:
 *                         aktif:
 *                           type: integer
 *                           example: 9
 *                         segera_berakhir:
 *                           type: integer
 *                           example: 4
 *                         kadaluwarsa:
 *                           type: integer
 *                           example: 3
 *                         perlu_perpanjangan:
 *                           type: integer
 *                           example: 7
 *                     members:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_membership:
 *                             type: integer
 *                             example: 1
 *                           nomor_kartu:
 *                             type: string
 *                             example: MBR-0001
 *                           nama_pengunjung:
 *                             type: string
 *                             example: Rizky Pratama Wijaya
 *                           id_paket:
 *                             type: integer
 *                             example: 4
 *                           nama_paket:
 *                             type: string
 *                             example: Gym+Treadmill
 *                           tanggal_mulai:
 *                             type: string
 *                             format: date
 *                             example: "2025-04-21"
 *                           tanggal_akhir:
 *                             type: string
 *                             format: date
 *                             example: "2025-05-21"
 *                           status_membership:
 *                             type: string
 *                             enum: [Aktif, Segera Berakhir, Kadaluwarsa]
 *                             example: Segera Berakhir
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
 *                           example: 16
 *                         total_pages:
 *                           type: integer
 *                           example: 2
 *       400:
 *         description: Query parameter tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.get("/subscriptions", verifyToken, validate(getSubscriptionsQuerySchema, "query"), getAllSubscriptions);

/**
 * @swagger
 * /subscriptions:
 *   post:
 *     summary: Perpanjang membership
 *     description: Membuat riwayat membership baru untuk member yang sudah terdaftar (tanggal berakhir dihitung otomatis dari durasi paket) dan otomatis mencatat transaksi pembayaran perpanjangan.
 *     tags: [Subscriptions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - id_membership
 *               - id_paket
 *               - tanggal_mulai
 *               - metode_pembayaran
 *               - status_pembayaran
 *             properties:
 *               id_membership:
 *                 type: integer
 *                 example: 1
 *               id_paket:
 *                 type: integer
 *                 example: 4
 *               tanggal_mulai:
 *                 type: string
 *                 format: date
 *                 example: "2026-12-04"
 *               metode_pembayaran:
 *                 type: string
 *                 enum: [Cash, Transfer, QRIS]
 *                 example: Cash
 *               status_pembayaran:
 *                 type: string
 *                 enum: [Belum_Bayar, Lunas]
 *                 example: Lunas
 *     responses:
 *       201:
 *         description: Perpanjangan membership berhasil disimpan
 *       400:
 *         description: Payload tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Member atau paket tidak ditemukan
 */
router.post(
    "/subscriptions",
    verifyToken,
    validate(postSubscriptionPayloadSchema),
    renewSubscription
);

export default router;
