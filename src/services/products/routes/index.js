import { Router } from "express";
import verifyToken from "../../../middlewares/auth.js";
import validate from "../../../middlewares/validate.js";
import {
    addNewProduct,
    deleteProductById,
    getAllProducts,
    updateProductById,
} from "../controllers/product-controllers.js";
import {
    getProductsQuerySchema,
    patchProductPayloadSchema,
    postProductPayloadSchema,
} from "../validators/schema.js";

const router = Router();

/**
 * @swagger
 * /products:
 *   get:
 *     summary: Ambil seluruh data produk & ringkasan stok (card atas)
 *     description: Mengembalikan ringkasan statistik produk (Total Produk, Total Stok, Jumlah Kategori) beserta daftar produk F&B. Mendukung filter kategori dan pencarian nama produk.
 *     tags: [Products]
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
 *         name: kategori
 *         schema:
 *           type: string
 *           enum: [Semua, Minuman, Makanan]
 *         description: Filter tab kategori produk (kosongkan atau isi "Semua" untuk menampilkan semua kategori)
 *         example: Minuman
 *       - in: query
 *         name: nama
 *         schema:
 *           type: string
 *         description: Cari berdasarkan nama produk (case-insensitive)
 *         example: Air Mineral
 *     responses:
 *       200:
 *         description: Data seluruh produk berhasil diambil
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
 *                   example: Data seluruh produk berhasil diambil
 *                 data:
 *                   type: object
 *                   properties:
 *                     summary:
 *                       type: object
 *                       properties:
 *                         total_produk:
 *                           type: integer
 *                           example: 7
 *                         total_stok:
 *                           type: integer
 *                           example: 168
 *                         jumlah_kategori:
 *                           type: integer
 *                           example: 2
 *                     products:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id_produk:
 *                             type: integer
 *                             example: 1
 *                           kode_produk:
 *                             type: string
 *                             example: PRD-001
 *                           nama_produk:
 *                             type: string
 *                             example: Air Mineral 600ml
 *                           kategori_produk:
 *                             type: string
 *                             enum: [Makanan, Minuman]
 *                             example: Minuman
 *                           harga_produk:
 *                             type: number
 *                             example: 5000
 *                           stok:
 *                             type: integer
 *                             example: 48
 *                           status_stok:
 *                             type: string
 *                             enum: [Tersedia, Stok Menipis, Habis]
 *                             example: Tersedia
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
 *                           example: 15
 *                         total_pages:
 *                           type: integer
 *                           example: 2
 *       400:
 *         description: Query parameter tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.get("/products", verifyToken, validate(getProductsQuerySchema, "query"), getAllProducts);

/**
 * @swagger
 * /products:
 *   post:
 *     summary: Tambah produk baru
 *     description: Menambahkan produk makanan atau minuman baru ke katalog Summit Gym.
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nama_produk
 *               - kategori_produk
 *               - harga_produk
 *               - stok
 *             properties:
 *               nama_produk:
 *                 type: string
 *                 example: Air Mineral 600ml
 *               kategori_produk:
 *                 type: string
 *                 enum: [Makanan, Minuman]
 *                 example: Minuman
 *               harga_produk:
 *                 type: number
 *                 minimum: 0
 *                 example: 5000
 *               stok:
 *                 type: integer
 *                 minimum: 0
 *                 example: 24
 *     responses:
 *       201:
 *         description: Produk berhasil ditambahkan
 *       400:
 *         description: Payload tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.post("/products", verifyToken, validate(postProductPayloadSchema), addNewProduct);

/**
 * @swagger
 * /products/{id}:
 *   patch:
 *     summary: Edit produk berdasarkan ID (partial update)
 *     description: Memperbarui satu atau beberapa field data produk (termasuk update stok). Minimal 1 field wajib dikirim.
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID produk (`id_produk`)
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             minProperties: 1
 *             properties:
 *               nama_produk:
 *                 type: string
 *                 example: Air Mineral 600ml Dingin
 *               kategori_produk:
 *                 type: string
 *                 enum: [Makanan, Minuman]
 *                 example: Minuman
 *               harga_produk:
 *                 type: number
 *                 minimum: 0
 *                 example: 6000
 *               stok:
 *                 type: integer
 *                 minimum: 0
 *                 example: 50
 *     responses:
 *       200:
 *         description: Produk berhasil diperbarui
 *       400:
 *         description: Payload kosong atau tidak valid
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Produk tidak ditemukan
 */
router.patch("/products/:id", verifyToken, validate(patchProductPayloadSchema), updateProductById);

/**
 * @swagger
 * /products/{id}:
 *   delete:
 *     summary: Hapus produk berdasarkan ID
 *     description: Menghapus produk dari katalog berdasarkan `id_produk`.
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID produk (`id_produk`)
 *         example: 1
 *     responses:
 *       200:
 *         description: Produk berhasil dihapus
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *       404:
 *         description: Produk tidak ditemukan
 */
router.delete("/products/:id", verifyToken, deleteProductById);

export default router;
