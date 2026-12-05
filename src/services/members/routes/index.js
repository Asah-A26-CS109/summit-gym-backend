import { Router } from "express";
import { addNewMember, editMemberById, getAllMembers, getMemberById } from "../controllers/member-controllers.js";
import verifyToken from "../../../middlewares/auth.js";
import validate from "../../../middlewares/validate.js";
import { getMembersQuerySchema, patchMemberPayloadSchema, postMemberPayloadSchema } from "../validators/schema.js";

const router = Router();

/**
 * @swagger
 * /members:
 *   get:
 *     summary: Ambil seluruh data member
 *     description: Mengembalikan daftar seluruh member beserta riwayat paket terakhir dan status membership. Mendukung filter opsional melalui query parameter.
 *     tags: [Members]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: nama
 *         schema:
 *           type: string
 *         description: Filter berdasarkan nama pengunjung (pencarian parsial, tidak case-sensitive)
 *         example: Budi
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [Aktif, Segera Berakhir, Kadaluwarsa]
 *         description: Filter berdasarkan status membership
 *       - in: query
 *         name: paket
 *         schema:
 *           type: string
 *         description: Filter berdasarkan nama paket
 *         example: Gym
 *       - in: query
 *         name: risiko
 *         schema:
 *           type: string
 *         description: Filter berdasarkan tingkat risiko AI (opsional)
 *     responses:
 *       200:
 *         description: Data seluruh member berhasil diambil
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
 *                   example: Data seluruh member berhasil diambil
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id_membership:
 *                         type: integer
 *                         example: 1
 *                       nomor_kartu:
 *                         type: string
 *                         example: MBR-1001
 *                       id_riwayat:
 *                         type: integer
 *                         example: 10
 *                       nama_paket:
 *                         type: string
 *                         example: Gym
 *                       tanggal_mulai:
 *                         type: string
 *                         format: date
 *                         example: "2026-12-01"
 *                       tanggal_akhir:
 *                         type: string
 *                         format: date
 *                         example: "2026-12-31"
 *                       nama:
 *                         type: string
 *                         example: Budi Santoso
 *                       no_telp:
 *                         type: string
 *                         example: "081234567890"
 *                       status_membership:
 *                         type: string
 *                         enum: [Aktif, Segera Berakhir, Kadaluwarsa]
 *                         example: Aktif
 *                       risiko_ai:
 *                         type: string
 *                         example: Rendah
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.get("/members", verifyToken, validate(getMembersQuerySchema, "query"), getAllMembers);

/**
 * @swagger
 * /members/{id}:
 *   get:
 *     summary: Ambil detail member berdasarkan ID
 *     description: Mengembalikan detail lengkap 1 member beserta daftar riwayat membership dan riwayat kunjungannya.
 *     tags: [Members]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID membership (`id_membership`)
 *         example: 1
 *     responses:
 *       200:
 *         description: Detail member berhasil diambil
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
 *                   example: Detail member berhasil diambil
 *                 data:
 *                   type: object
 *                   properties:
 *                     id_membership:
 *                       type: integer
 *                       example: 1
 *                     nomor_kartu:
 *                       type: string
 *                       example: MBR-1001
 *                     nama_pengunjung:
 *                       type: string
 *                       example: Budi Santoso
 *                     jenis_kelamin:
 *                       type: string
 *                       enum: [Laki-Laki, Wanita]
 *                       example: Laki-Laki
 *                     no_telp:
 *                       type: string
 *                       example: "081234567890"
 *                     alamat_pengunjung:
 *                       type: string
 *                       example: Jl. Merdeka No. 10, Bandung
 *                     risiko_ai:
 *                       type: string
 *                       example: Rendah
 *                     riwayat_membership:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_riwayat:
 *                             type: integer
 *                             example: 10
 *                           nama_paket:
 *                             type: string
 *                             example: Gym
 *                           tanggal_mulai:
 *                             type: string
 *                             format: date
 *                             example: "2026-12-01"
 *                           tanggal_akhir:
 *                             type: string
 *                             format: date
 *                             example: "2026-12-31"
 *                           status_membership:
 *                             type: string
 *                             example: Aktif
 *                     riwayat_kunjungan:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           tanggal_kunjungan:
 *                             type: string
 *                             format: date
 *                             example: "2026-12-02"
 *                           waktu_check_in:
 *                             type: string
 *                             example: "08:30:00"
 *                           waktu_check_out:
 *                             type: string
 *                             example: "10:15:00"
 *                           nomor_loker:
 *                             type: string
 *                             example: LKR010
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Member tidak ditemukan
 */
router.get("/members/:id", verifyToken, getMemberById);

/**
 * @swagger
 * /members:
 *   post:
 *     summary: Tambah member baru
 *     description: Mendaftarkan pengunjung baru sekaligus membuat data membership (nomor kartu otomatis), riwayat membership (tanggal akhir dihitung otomatis dari durasi paket), dan catatan transaksi.
 *     tags: [Members]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nama_pengunjung
 *               - no_telp
 *               - jenis_kelamin
 *               - alamat_pengunjung
 *               - id_paket
 *               - tanggal_mulai
 *               - metode_pembayaran
 *               - status_pembayaran
 *             properties:
 *               nama_pengunjung:
 *                 type: string
 *                 example: Budi Santoso
 *               no_telp:
 *                 type: string
 *                 example: "081234567890"
 *               jenis_kelamin:
 *                 type: string
 *                 enum: [Laki-Laki, Wanita]
 *                 example: Laki-Laki
 *               alamat_pengunjung:
 *                 type: string
 *                 example: Jl. Merdeka No. 10, Bandung
 *               id_paket:
 *                 type: integer
 *                 example: 2
 *               tanggal_mulai:
 *                 type: string
 *                 format: date
 *                 example: "2026-12-03"
 *               metode_pembayaran:
 *                 type: string
 *                 enum: [Cash, Transfer, QRIS]
 *                 example: QRIS
 *               status_pembayaran:
 *                 type: string
 *                 enum: [Belum_Bayar, Lunas]
 *                 example: Lunas
 *     responses:
 *       201:
 *         description: Member berhasil ditambahkan
 *       400:
 *         description: Payload tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.post("/members", verifyToken, validate(postMemberPayloadSchema), addNewMember);

/**
 * @swagger
 * /members/{id}:
 *   patch:
 *     summary: Edit data member (partial update)
 *     description: Memperbarui satu atau beberapa field data member (pengunjung, riwayat membership, dan/atau transaksi). Minimal 1 field wajib dikirim.
 *     tags: [Members]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID membership (`id_membership`)
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             minProperties: 1
 *             properties:
 *               nama_pengunjung:
 *                 type: string
 *                 example: Budi Santoso Updated
 *               no_telp:
 *                 type: string
 *                 example: "089876543210"
 *               jenis_kelamin:
 *                 type: string
 *                 enum: [Laki-Laki, Wanita]
 *                 example: Laki-Laki
 *               alamat_pengunjung:
 *                 type: string
 *                 example: Jl. Asia Afrika No. 5, Bandung
 *               id_riwayat_membership:
 *                 type: integer
 *                 description: Opsional; jika tidak diisi akan memperbarui riwayat terakhir
 *                 example: 10
 *               id_paket:
 *                 type: integer
 *                 example: 4
 *               tanggal_mulai:
 *                 type: string
 *                 format: date
 *                 example: "2026-12-05"
 *               metode_pembayaran:
 *                 type: string
 *                 enum: [Cash, Transfer, QRIS]
 *                 example: Transfer
 *               status_pembayaran:
 *                 type: string
 *                 enum: [Belum_Bayar, Lunas]
 *                 example: Lunas
 *     responses:
 *       200:
 *         description: Member berhasil diperbarui
 *       400:
 *         description: Payload kosong atau tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Member tidak ditemukan
 */
router.patch("/members/:id", verifyToken, validate(patchMemberPayloadSchema), editMemberById);

export default router;
