import Joi from "joi";
import { paginationQuerySchema } from "../../../utils/pagination.js";

export const getSubscriptionsQuerySchema = Joi.object({
    status: Joi.string()
        .valid(
            "perlu_perpanjangan",
            "perlu perpanjangan",
            "semua",
            "aktif",
            "segera_berakhir",
            "segera berakhir",
            "kadaluwarsa"
        )
        .insensitive(),
    nama: Joi.string().allow(""),
}).concat(paginationQuerySchema);

export const postSubscriptionPayloadSchema = Joi.object({
    id_membership: Joi.number().integer().required(),
    id_paket: Joi.number().integer().required(),
    tanggal_mulai: Joi.date().required(),
    metode_pembayaran: Joi.string().valid("Cash", "Transfer", "QRIS").required(),
    status_pembayaran: Joi.string().valid("Belum_Bayar", "Lunas").required(),
});
