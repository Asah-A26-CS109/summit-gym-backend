import { Router } from "express";
import verifyToken from "../../../middlewares/auth.js";
import validate from "../../../middlewares/validate.js";
import {
    addNewPackage,
    deletePackageById,
    getAllPackages,
    updatePackageById,
} from "../controllers/package-controllers.js";
import {
    getPackagesQuerySchema,
    patchPackagePayloadSchema,
    postPackagePayloadSchema,
} from "../validators/schema.js";

const router = Router();

/**
 * @swagger
 * /packages:
 *   get:
 *     summary: Ambil seluruh data paket
 *     description: Mengembalikan daftar master paket gym. Mendukung filter opsional berdasarkan satuan durasi (Hari atau Bulan).
 *     tags: [Packages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: satuan_durasi
 *         schema:
 *           type: string
 *           enum: [Hari, Bulan]
 *         description: Filter paket berdasarkan satuan durasi
 *         example: Bulan
 *     responses:
 *       200:
 *         description: Data seluruh paket berhasil diambil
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
 *                   example: Data seluruh paket berhasil diambil
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id_paket:
 *                         type: integer
 *                         example: 2
 *                       nama_paket:
 *                         type: string
 *                         example: Gym
 *                       durasi:
 *                         type: integer
 *                         example: 1
 *                       satuan_durasi:
 *                         type: string
 *                         enum: [Hari, Bulan]
 *                         example: Bulan
 *                       harga:
 *                         type: number
 *                         example: 150000
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.get("/packages", verifyToken, validate(getPackagesQuerySchema, "query"), getAllPackages);

/**
 * @swagger
 * /packages:
 *   post:
 *     summary: Tambah paket baru
 *     description: Menambahkan data master paket gym baru.
 *     tags: [Packages]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nama_paket
 *               - durasi
 *               - satuan_durasi
 *               - harga
 *             properties:
 *               nama_paket:
 *                 type: string
 *                 example: Gym+Treadmill
 *               durasi:
 *                 type: integer
 *                 minimum: 1
 *                 example: 3
 *               satuan_durasi:
 *                 type: string
 *                 enum: [Hari, Bulan]
 *                 example: Bulan
 *               harga:
 *                 type: number
 *                 minimum: 0
 *                 example: 550000
 *     responses:
 *       201:
 *         description: Paket berhasil ditambahkan
 *       400:
 *         description: Payload tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.post("/packages", verifyToken, validate(postPackagePayloadSchema), addNewPackage);

/**
 * @swagger
 * /packages/{id}:
 *   patch:
 *     summary: Edit paket berdasarkan ID (partial update)
 *     description: Memperbarui satu atau beberapa field data paket. Minimal 1 field wajib dikirim.
 *     tags: [Packages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID paket (`id_paket`)
 *         example: 2
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             minProperties: 1
 *             properties:
 *               nama_paket:
 *                 type: string
 *                 example: Gym
 *               durasi:
 *                 type: integer
 *                 minimum: 1
 *                 example: 1
 *               satuan_durasi:
 *                 type: string
 *                 enum: [Hari, Bulan]
 *                 example: Bulan
 *               harga:
 *                 type: number
 *                 minimum: 0
 *                 example: 175000
 *     responses:
 *       200:
 *         description: Paket berhasil diperbarui
 *       400:
 *         description: Payload kosong atau tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Paket tidak ditemukan
 */
router.patch("/packages/:id", verifyToken, validate(patchPackagePayloadSchema), updatePackageById);

/**
 * @swagger
 * /packages/{id}:
 *   delete:
 *     summary: Hapus paket berdasarkan ID
 *     description: Menghapus data master paket berdasarkan `id_paket`.
 *     tags: [Packages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID paket (`id_paket`)
 *         example: 5
 *     responses:
 *       200:
 *         description: Paket berhasil dihapus
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Paket tidak ditemukan
 */
router.delete("/packages/:id", verifyToken, deletePackageById);

export default router;
