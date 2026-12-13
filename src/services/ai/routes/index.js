import { Router } from "express";
import {
    generateDraftMessage,
    getAllMemberPredictions,
} from "../controllers/ai-controllers.js";
import verifyToken, { verifyTokenOrCron } from "../../../middlewares/auth.js";
import validate from "../../../middlewares/validate.js";
import {
    generateDraftPayloadSchema,
    predictMembersPayloadSchema,
} from "../validators/schema.js";

const router = Router();

/**
 * @swagger
 * /ai/predictions:
 *   post:
 *     summary: Prediksi risiko tidak memperpanjang seluruh member
 *     description: Mengambil data seluruh member beserta kunjungan 60 hari terakhir dari database, mengirimkannya secara batch (maks 100 member/request) ke layanan AI FastAPI (`POST /api/v1/predict-renewal-risk`), memperbarui kolom `risiko_ai` & `risiko_updated_at` di tabel `membership`, lalu mengembalikan hasil prediksi (skor 0-1 & label Rendah/Sedang/Tinggi).
 *     tags: [AI]
 *     security:
 *       - bearerAuth: []
 *       - cronSecretAuth: []
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               tanggal_acuan:
 *                 type: string
 *                 format: date
 *                 description: Opsional (format YYYY-MM-DD); default hari ini (WIB)
 *                 example: "2026-12-12"
 *     responses:
 *       200:
 *         description: Prediksi risiko member berhasil diambil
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
 *                   example: Prediksi risiko member berhasil diambil
 *                 data:
 *                   type: object
 *                   properties:
 *                     model_version:
 *                       type: string
 *                       example: random_forest-20261212
 *                     tanggal_acuan:
 *                       type: string
 *                       format: date
 *                       example: "2026-12-12"
 *                     total_diprediksi:
 *                       type: integer
 *                       example: 12
 *                     hasil:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_membership:
 *                             type: integer
 *                             example: 12
 *                           nomor_kartu:
 *                             type: string
 *                             example: MBR-0012
 *                           nama_pengunjung:
 *                             type: string
 *                             example: Budi Santoso
 *                           nama_paket:
 *                             type: string
 *                             example: Gym+Treadmill
 *                           tanggal_akhir:
 *                             type: string
 *                             format: date
 *                             example: "2026-12-19"
 *                           skor:
 *                             type: number
 *                             example: 0.8
 *                           label:
 *                             type: string
 *                             enum: [Rendah, Sedang, Tinggi]
 *                             example: Tinggi
 *       400:
 *         description: Format tanggal_acuan tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       503:
 *         description: Layanan AI tidak dapat dijangkau atau belum dikonfigurasi
 */
router.post(
    "/ai/predictions",
    verifyTokenOrCron,
    validate(predictMembersPayloadSchema),
    getAllMemberPredictions
);

/**
 * @swagger
 * /ai/draft-message:
 *   post:
 *     summary: Generate draf pesan pengingat perpanjangan (Gemini)
 *     description: Mengambil nama, paket, dan tanggal jatuh tempo terakhir member dari database (tanpa mengirim nomor telepon atau alamat), lalu meminta layanan AI FastAPI (`POST /api/v1/generate-reminder`) membuat draf pesan siap salin lewat Gemini (dengan fallback otomatis ke template jika Gemini tidak tersedia).
 *     tags: [AI]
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
 *             properties:
 *               id_membership:
 *                 type: integer
 *                 example: 1
 *               tanggal_acuan:
 *                 type: string
 *                 format: date
 *                 description: Opsional (format YYYY-MM-DD); default hari ini (WIB)
 *                 example: "2026-12-12"
 *     responses:
 *       200:
 *         description: Draf pesan berhasil dibuat (dari Gemini atau template fallback)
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
 *                   example: Draf pesan berhasil dibuat
 *                 data:
 *                   type: object
 *                   properties:
 *                     id_membership:
 *                       type: integer
 *                       example: 1
 *                     nama:
 *                       type: string
 *                       example: Budi Santoso
 *                     nama_paket:
 *                       type: string
 *                       example: Gym
 *                     tanggal_jatuh_tempo:
 *                       type: string
 *                       format: date
 *                       example: "2026-12-19"
 *                     draf:
 *                       type: string
 *                       example: Halo Kak Budi Santoso! Paket Gym kamu akan berakhir pada 19 Desember 2026...
 *                     sumber:
 *                       type: string
 *                       enum: [gemini, template]
 *                       example: gemini
 *                     sisa_hari:
 *                       type: integer
 *                       example: 7
 *       400:
 *         description: Payload tidak valid atau member tidak punya riwayat membership
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Member tidak ditemukan
 *       503:
 *         description: Layanan AI tidak dapat dijangkau
 */
router.post(
    "/ai/draft-message",
    verifyToken,
    validate(generateDraftPayloadSchema),
    generateDraftMessage
);

export default router;
