import { Router } from "express";
import { addNewMember, editMemberById, getAllMembers, getMemberById, getMemberSubscriptions, getMemberVisits, upgradeMembershipById } from "../controllers/member-controllers.js";
import verifyToken from "../../../middlewares/auth.js";
import validate from "../../../middlewares/validate.js";
import { getMembersQuerySchema, patchMemberPayloadSchema, postMemberPayloadSchema, upgradeMemberPayloadSchema } from "../validators/schema.js";
import { paginationQuerySchema } from "../../../utils/pagination.js";

const router = Router();

/**
 * @swagger
 * /members:
 *   get:
 *     summary: Ambil seluruh data member (dengan pagination)
 *     description: Mengembalikan daftar member per halaman (8 data per halaman) beserta riwayat paket terakhir, status membership, dan metadata pagination. Mendukung filter opsional melalui query parameter.
 *     tags: [Members]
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
 *         name: risiko_ai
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
 *                   type: object
 *                   properties:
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
 *                             example: MBR-1001
 *                           id_riwayat:
 *                             type: integer
 *                             example: 10
 *                           nama_paket:
 *                             type: string
 *                             example: Gym
 *                           harga_paket:
 *                             type: number
 *                             example: 150000
 *                           durasi_bulan:
 *                             type: integer
 *                             example: 1
 *                           durasi_hari:
 *                             type: integer
 *                             description: Durasi paket dalam satuan hari (durasi bulan x 30)
 *                             example: 30
 *                           tanggal_mulai:
 *                             type: string
 *                             format: date
 *                             example: "2026-12-01"
 *                           tanggal_akhir:
 *                             type: string
 *                             format: date
 *                             example: "2026-12-31"
 *                           nama:
 *                             type: string
 *                             example: Budi Santoso
 *                           jenis_kelamin:
 *                             type: string
 *                             enum: [Laki-Laki, Wanita]
 *                             example: Laki-Laki
 *                           no_telp:
 *                             type: string
 *                             example: "081234567890"
 *                           alamat_pengunjung:
 *                             type: string
 *                             example: Jl. Merdeka No. 10, Bandung
 *                           status_membership:
 *                             type: string
 *                             enum: [Aktif, Segera Berakhir, Kadaluwarsa]
 *                             example: Aktif
 *                           risiko_ai:
 *                             type: string
 *                             example: Rendah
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
 *                           example: 25
 *                         total_pages:
 *                           type: integer
 *                           example: 4
 *       400:
 *         description: Query parameter tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.get("/members", verifyToken, validate(getMembersQuerySchema, "query"), getAllMembers);

/**
 * @swagger
 * /members/{id}:
 *   get:
 *     summary: Ambil profil detail member berdasarkan ID
 *     description: Mengembalikan informasi profil detail 1 member. Untuk daftar riwayat kunjungan dan riwayat membership, gunakan endpoint `/members/{id}/visits` dan `/members/{id}/subscriptions`.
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
 *                     nama_paket:
 *                       type: string
 *                       example: Gym+Treadmill
 *                     harga_paket:
 *                       type: number
 *                       example: 200000
 *                     durasi_bulan:
 *                       type: integer
 *                       example: 1
 *                     durasi_hari:
 *                       type: integer
 *                       description: Durasi paket dalam satuan hari (durasi bulan x 30)
 *                       example: 30
 *                     tanggal_mulai:
 *                       type: string
 *                       format: date
 *                       example: "2026-12-01"
 *                     tanggal_akhir:
 *                       type: string
 *                       format: date
 *                       example: "2026-12-31"
 *                     status_membership:
 *                       type: string
 *                       enum: [Aktif, Segera Berakhir, Kadaluwarsa]
 *                       example: Aktif
 *                     risiko_ai:
 *                       type: string
 *                       example: Rendah
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Member tidak ditemukan
 */
router.get("/members/:id", verifyToken, getMemberById);

/**
 * @swagger
 * /members/{id}/visits:
 *   get:
 *     summary: Ambil riwayat kunjungan member (dengan pagination)
 *     description: Mengembalikan daftar riwayat kunjungan (check-in/check-out & loker) milik 1 member dengan pagination 8 data per halaman.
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
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Nomor halaman pagination (8 data per halaman)
 *         example: 1
 *     responses:
 *       200:
 *         description: Riwayat kunjungan member berhasil diambil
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
 *                   example: Riwayat kunjungan member berhasil diambil
 *                 data:
 *                   type: object
 *                   properties:
 *                     riwayat_kunjungan:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_kunjungan:
 *                             type: integer
 *                             example: 103
 *                           tanggal_kunjungan:
 *                             type: string
 *                             format: date
 *                             example: "2026-12-02"
 *                           waktu_check_in:
 *                             type: string
 *                             example: "17:00:00"
 *                           waktu_check_out:
 *                             type: string
 *                             example: "18:25:00"
 *                           nomor_loker:
 *                             type: string
 *                             example: L-03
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
 *                           example: 12
 *                         total_pages:
 *                           type: integer
 *                           example: 2
 *       400:
 *         description: Query parameter tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Member tidak ditemukan
 */
router.get("/members/:id/visits", verifyToken, validate(paginationQuerySchema, "query"), getMemberVisits);

/**
 * @swagger
 * /members/{id}/subscriptions:
 *   get:
 *     summary: Ambil riwayat membership member (dengan pagination)
 *     description: Mengembalikan daftar riwayat paket langganan milik 1 member (diurutkan dari yang terbaru) dengan pagination 8 data per halaman.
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
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Nomor halaman pagination (8 data per halaman)
 *         example: 1
 *     responses:
 *       200:
 *         description: Riwayat membership member berhasil diambil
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
 *                   example: Riwayat membership member berhasil diambil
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
 *                             example: 10
 *                           nama_paket:
 *                             type: string
 *                             example: Gym+Treadmill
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
 *                             enum: [Aktif, Segera Berakhir, Kadaluwarsa]
 *                             example: Aktif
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
 *                           example: 3
 *                         total_pages:
 *                           type: integer
 *                           example: 1
 *       400:
 *         description: Query parameter tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Member tidak ditemukan
 */
router.get("/members/:id/subscriptions", verifyToken, validate(paginationQuerySchema, "query"), getMemberSubscriptions);

/**
 * @swagger
 * /members:
 *   post:
 *     summary: Tambah member baru (pengunjung baru atau pernah berkunjung)
 *     description: "Mendukung dua alur pendaftaran member: (1) Pengunjung Baru — kirim nama_pengunjung, no_telp, jenis_kelamin, alamat_pengunjung tanpa id_pengunjung; (2) Pernah Berkunjung — cukup kirim id_pengunjung dari dropdown GET /visits/non-members tanpa biodata pengunjung. Otomatis membuat membership (nomor kartu), riwayat membership, dan transaksi."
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
 *               - id_paket
 *               - tanggal_mulai
 *               - metode_pembayaran
 *               - status_pembayaran
 *             properties:
 *               id_pengunjung:
 *                 type: integer
 *                 description: Opsional; isi jika pengunjung sudah pernah berkunjung (jangan kirim biodata jika field ini diisi)
 *                 example: 25
 *               nama_pengunjung:
 *                 type: string
 *                 description: Wajib jika `id_pengunjung` tidak dikirim
 *                 example: Budi Santoso
 *               no_telp:
 *                 type: string
 *                 description: Wajib jika `id_pengunjung` tidak dikirim (unique)
 *                 example: "081234567890"
 *               jenis_kelamin:
 *                 type: string
 *                 enum: [Laki-Laki, Wanita]
 *                 description: Wajib jika `id_pengunjung` tidak dikirim
 *                 example: Laki-Laki
 *               alamat_pengunjung:
 *                 type: string
 *                 description: Wajib jika `id_pengunjung` tidak dikirim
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
 *         description: Payload tidak valid atau pengunjung sudah terdaftar sebagai member
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Pengunjung tidak ditemukan
 *       409:
 *         description: Nomor telepon sudah terdaftar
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
 *               tanggal_mulai:
 *                 type: string
 *                 format: date
 *                 example: "2026-12-05"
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

/**
 * @swagger
 * /members/upgrade:
 *   post:
 *     summary: Upgrade paket membership aktif ke Gym+Treadmill
 *     description: Meng-upgrade paket pada riwayat membership aktif milik member ke paket `Gym+Treadmill` dengan durasi yang sama, dan otomatis mencatat selisih biaya upgrade ke tabel transaksi (`id_kategori = 9`).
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
 *               - id_membership
 *               - metode_pembayaran
 *               - status_pembayaran
 *             properties:
 *               id_membership:
 *                 type: integer
 *                 example: 1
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
 *         description: Paket membership berhasil di-upgrade
 *       400:
 *         description: Payload tidak valid, member tidak memiliki paket aktif, atau sudah menggunakan Gym+Treadmill
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Member atau paket tujuan upgrade tidak ditemukan
 */
router.post("/members/upgrade", verifyToken, validate(upgradeMemberPayloadSchema), upgradeMembershipById);

export default router;
