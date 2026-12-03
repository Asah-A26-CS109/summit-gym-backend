import Joi from "joi";

export const postTransactionPayloadSchema = Joi.object({
    id_kategori: Joi.number().required(),
    id_riwayat: Joi.number().required(),
    id_kunjungan: Joi.number().required(),
    metode_pembayaran: Joi.string().valid("Cash", "Transfer", "QRIS").required(),
    total_transaksi: Joi.number().required(),
    status_pembayaran: Joi.string().valid("Belum_Bayar", "Lunas").required(),
    tangal_transaksi: Joi.date().required(),
    deskripsi: Joi.string().optional()
}); 