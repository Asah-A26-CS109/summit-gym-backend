import { Router } from "express";
import verifyToken from "../../../middlewares/auth.js";
import validate from "../../../middlewares/validate.js";
import {
    checkInMember,
    checkInNonMember,
    checkOutVisit,
    getActiveVisits,
    getAllVisits,
    getNonMemberVisitors,
} from "../controllers/visit-controllers.js";
import {
    getActiveVisitsQuerySchema,
    getNonMemberVisitorsQuerySchema,
    getVisitsQuerySchema,
    postMemberCheckInSchema,
    postNonMemberCheckInSchema,
} from "../validators/schema.js";

const router = Router();

/**
 * @swagger
 * /visits:
 *   get:
 *     summary: Ambil data kehadiran & 4 ringkasan card atas (dengan pagination)
 *     description: Mengembalikan 4 ringkasan KPI (Kunjungan Hari Ini, Member, Non-member, Sedang Berkunjung) beserta daftar kunjungan per halaman (8 data per halaman). Mendukung filter tab status, rentang tanggal, dan pencarian nama/loker.
 *     tags: [Visits]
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
 *         name: filter
 *         schema:
 *           type: string
 *           enum: [Semua, Sedang Berkunjung, sedang_berkunjung, Member, Non-member]
 *         description: Filter tab kehadiran
 *         example: Sedang Berkunjung
 *       - in: query
 *         name: tanggal_mulai
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter dari tanggal (YYYY-MM-DD)
 *         example: "2026-12-01"
 *       - in: query
 *         name: tanggal_akhir
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter sampai tanggal (YYYY-MM-DD)
 *         example: "2026-12-31"
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Cari berdasarkan nama pengunjung atau nomor loker
 *         example: L-12
 *     responses:
 *       200:
 *         description: Data kehadiran berhasil diambil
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
 *                   example: Data kehadiran berhasil diambil
 *                 data:
 *                   type: object
 *                   properties:
 *                     summary:
 *                       type: object
 *                       properties:
 *                         kunjungan_hari_ini:
 *                           type: integer
 *                           example: 6
 *                         member:
 *                           type: integer
 *                           example: 4
 *                         non_member:
 *                           type: integer
 *                           example: 2
 *                         sedang_berkunjung:
 *                           type: integer
 *                           example: 3
 *                     visits:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_kunjungan:
 *                             type: integer
 *                             example: 1
 *                           id_pengunjung:
 *                             type: integer
 *                             example: 12
 *                           id_membership:
 *                             type: integer
 *                             nullable: true
 *                             example: 1
 *                           nama_pengunjung:
 *                             type: string
 *                             example: Nadia Kusuma Wardhani
 *                           status_pengunjung:
 *                             type: string
 *                             enum: [Membership, Non-Membership]
 *                             example: Membership
 *                           nama_paket:
 *                             type: string
 *                             example: Gym+Treadmill
 *                           nomor_loker:
 *                             type: string
 *                             nullable: true
 *                             example: L-12
 *                           tanggal_kunjungan:
 *                             type: string
 *                             format: date
 *                             example: "2026-12-12"
 *                           waktu_check_in:
 *                             type: string
 *                             example: "15:30:00"
 *                           waktu_check_out:
 *                             type: string
 *                             nullable: true
 *                             example: null
 *                           status_kunjungan:
 *                             type: string
 *                             enum: [Aktif, Selesai]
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
 *                           example: 9
 *                         total_pages:
 *                           type: integer
 *                           example: 2
 *       400:
 *         description: Query parameter tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.get("/visits", verifyToken, validate(getVisitsQuerySchema, "query"), getAllVisits);

/**
 * @swagger
 * /visits/active:
 *   get:
 *     summary: Ambil daftar pengunjung/member yang sedang berkunjung (belum check-out)
 *     description: Mengembalikan seluruh kunjungan aktif (`waktu_check_out` masih `null`) tanpa pagination. Cocok untuk dropdown pilih pengunjung (`id_kunjungan`) pada form tambah transaksi pemasukan.
 *     tags: [Visits]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Cari berdasarkan nama pengunjung atau nomor loker
 *         example: Budi
 *     responses:
 *       200:
 *         description: Daftar pengunjung yang sedang berkunjung berhasil diambil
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
 *                   example: Daftar pengunjung yang sedang berkunjung berhasil diambil
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id_kunjungan:
 *                         type: integer
 *                         example: 12
 *                       id_pengunjung:
 *                         type: integer
 *                         example: 5
 *                       id_membership:
 *                         type: integer
 *                         nullable: true
 *                         example: 3
 *                       nama_pengunjung:
 *                         type: string
 *                         example: Budi Santoso
 *                       status_pengunjung:
 *                         type: string
 *                         enum: [Membership, Non-Membership]
 *                         example: Membership
 *                       nomor_loker:
 *                         type: string
 *                         nullable: true
 *                         example: L-12
 *                       tanggal_kunjungan:
 *                         type: string
 *                         format: date
 *                         example: "2026-12-15"
 *                       waktu_check_in:
 *                         type: string
 *                         example: "09:15 WIB"
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.get(
    "/visits/active",
    verifyToken,
    validate(getActiveVisitsQuerySchema, "query"),
    getActiveVisits
);

/**
 * @swagger
 * /visits/non-members:
 *   get:
 *     summary: Ambil daftar pengunjung non-member (untuk dropdown "Pernah Berkunjung")
 *     description: Mengembalikan daftar pengunjung non-member yang sudah tersimpan di database untuk mengisi dropdown pencarian saat check-in pengunjung harian yang pernah datang.
 *     tags: [Visits]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Cari berdasarkan nama pengunjung atau nomor kontak
 *         example: Arif
 *     responses:
 *       200:
 *         description: Daftar pengunjung non-member berhasil diambil (beserta tanggal_kunjungan_terakhir untuk dropdown Pernah Berkunjung)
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
 *                   example: Daftar pengunjung non-member berhasil diambil
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id_pengunjung:
 *                         type: integer
 *                         example: 25
 *                       nama_pengunjung:
 *                         type: string
 *                         example: Budi Santoso
 *                       no_telp:
 *                         type: string
 *                         example: "081234567890"
 *                       jenis_kelamin:
 *                         type: string
 *                         example: Laki-Laki
 *                       alamat_pengunjung:
 *                         type: string
 *                         example: Jl. Merdeka No. 10
 *                       total_kunjungan:
 *                         type: integer
 *                         example: 3
 *                       tanggal_kunjungan_terakhir:
 *                         type: string
 *                         format: date
 *                         nullable: true
 *                         example: "2026-12-14"
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.get(
    "/visits/non-members",
    verifyToken,
    validate(getNonMemberVisitorsQuerySchema, "query"),
    getNonMemberVisitors
);

/**
 * @swagger
 * /visits/member:
 *   post:
 *     summary: Check-in pengunjung Member Bulanan
 *     description: Mencatat kehadiran member yang terdaftar. Menolak otomatis (`400`) jika membership sudah kadaluwarsa.
 *     tags: [Visits]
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
 *               nomor_loker:
 *                 type: string
 *                 nullable: true
 *                 example: L-10
 *     responses:
 *       201:
 *         description: Check-in member berhasil dicatat
 *       400:
 *         description: Payload tidak valid atau membership telah kadaluwarsa
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Member tidak ditemukan
 */
router.post(
    "/visits/member",
    verifyToken,
    validate(postMemberCheckInSchema),
    checkInMember
);

/**
 * @swagger
 * /visits/non-member:
 *   post:
 *     summary: Check-in pengunjung Non-member (Harian Baru atau Pernah Berkunjung)
 *     description: Mencatat kehadiran non-member harian sekaligus mencatat transaksi tiket harian secara otomatis. Jika pengunjung **sudah pernah berkunjung**, cukup kirim `id_pengunjung` saja (tanpa field profil pengunjung). Jika **pengunjung baru**, kirim `nama_pengunjung`, `no_telp`, `jenis_kelamin`, dan `alamat_pengunjung`.
 *     tags: [Visits]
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
 *               - metode_pembayaran
 *               - status_pembayaran
 *             properties:
 *               id_pengunjung:
 *                 type: integer
 *                 description: Kirim field ini saja (tanpa data profil) jika pengunjung sudah pernah berkunjung
 *                 example: 25
 *               nama_pengunjung:
 *                 type: string
 *                 description: Wajib jika pengunjung harian baru (id_pengunjung tidak dikirim)
 *                 example: Arif Budiman
 *               no_telp:
 *                 type: string
 *                 description: Wajib jika pengunjung harian baru
 *                 example: "081290001122"
 *               jenis_kelamin:
 *                 type: string
 *                 enum: [Laki-Laki, Wanita]
 *                 description: Wajib jika pengunjung harian baru
 *                 example: Laki-Laki
 *               alamat_pengunjung:
 *                 type: string
 *                 description: Wajib jika pengunjung harian baru
 *                 example: Jl. Kaliurang No. 12, Sleman
 *               id_paket:
 *                 type: integer
 *                 description: ID paket harian dari Master Paket
 *                 example: 1
 *               nomor_loker:
 *                 type: string
 *                 nullable: true
 *                 example: L-19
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
 *         description: Check-in non-member berhasil dicatat beserta transaksi otomatis
 *       400:
 *         description: Payload tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Paket atau pengunjung tidak ditemukan
 */
router.post(
    "/visits/non-member",
    verifyToken,
    validate(postNonMemberCheckInSchema),
    checkInNonMember
);

/**
 * @swagger
 * /visits/{id}/check-out:
 *   patch:
 *     summary: Catat Check-out pengunjung
 *     description: Mengisi `waktu_check_out` dengan waktu saat ini (WIB) untuk kunjungan yang masih aktif.
 *     tags: [Visits]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID kunjungan (`id_kunjungan`)
 *         example: 1
 *     responses:
 *       200:
 *         description: Check-out berhasil dicatat
 *       400:
 *         description: Pengunjung sudah melakukan check-out sebelumnya
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Data kunjungan tidak ditemukan
 */
router.patch("/visits/:id/check-out", verifyToken, checkOutVisit);

export default router;
