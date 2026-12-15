import Joi from "joi";
import { paginationQuerySchema } from "../../../utils/pagination.js";

export const getVisitsQuerySchema = Joi.object({
    filter: Joi.string()
        .valid(
            "Semua",
            "Sedang Berkunjung",
            "sedang_berkunjung",
            "Member",
            "Membership",
            "Non-member",
            "Non-Membership"
        )
        .insensitive(),
    tanggal_mulai: Joi.date(),
    tanggal_akhir: Joi.date(),
    search: Joi.string().allow(""),
}).concat(paginationQuerySchema);

export const getNonMemberVisitorsQuerySchema = Joi.object({
    search: Joi.string().allow(""),
});

export const getActiveVisitsQuerySchema = Joi.object({
    search: Joi.string().allow(""),
});

export const postMemberCheckInSchema = Joi.object({
    id_membership: Joi.number().integer().required(),
    nomor_loker: Joi.string().trim().allow("", null).optional(),
});

export const postNonMemberCheckInSchema = Joi.object({
    // Jika sudah pernah berkunjung, cukup kirim id_pengunjung saja
    id_pengunjung: Joi.number().integer().optional(),

    // Wajib jika pengunjung harian baru (id_pengunjung tidak dikirim)
    nama_pengunjung: Joi.string().trim().when("id_pengunjung", {
        is: Joi.exist(),
        then: Joi.forbidden(),
        otherwise: Joi.required(),
    }),
    no_telp: Joi.string().trim().when("id_pengunjung", {
        is: Joi.exist(),
        then: Joi.forbidden(),
        otherwise: Joi.required(),
    }),
    jenis_kelamin: Joi.string().valid("Laki-Laki", "Wanita").when("id_pengunjung", {
        is: Joi.exist(),
        then: Joi.forbidden(),
        otherwise: Joi.required(),
    }),
    alamat_pengunjung: Joi.string().trim().when("id_pengunjung", {
        is: Joi.exist(),
        then: Joi.forbidden(),
        otherwise: Joi.required(),
    }),

    // Shared fields (wajib untuk keduanya)
    id_paket: Joi.number().integer().required(),
    nomor_loker: Joi.string().trim().allow("", null).optional(),
    metode_pembayaran: Joi.string().valid("Cash", "Transfer", "QRIS").required(),
    status_pembayaran: Joi.string().valid("Belum_Bayar", "Lunas").required(),
});
