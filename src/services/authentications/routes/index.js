import { Router } from "express";
import { login, logout, refreshToken } from "../controllers/authentication-controllers.js";
import validate from "../../../middlewares/validate.js";
import verifyToken from "../../../middlewares/auth.js";
import { postAuthenticationPayloadSchema, putAuthenticationPayloadSchema } from "../validators/schema.js";

const router = Router();

/**
 * @swagger
 * /login:
 *   post:
 *     summary: Login user
 *     tags: [Authentications]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: user@example.com
 *               password:
 *                 type: string
 *                 example: password123
 *     responses:
 *       200:
 *         description: Login berhasil
 *       400:
 *         description: Payload tidak valid
 *       401:
 *         description: Email atau password salah
 */
router.post("/login", validate(postAuthenticationPayloadSchema), login)

/**
 * @swagger
 * /logout:
 *   post:
 *     summary: Logout user
 *     tags: [Authentications]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout berhasil
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 */
router.post("/logout", verifyToken, logout)

router.put("/refresh", validate(putAuthenticationPayloadSchema), refreshToken);

export default router