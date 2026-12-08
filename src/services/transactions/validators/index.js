import Joi from "joi";
import { paginationQuerySchema } from "../../../utils/pagination.js";

export const getTransactionsQuerySchema = Joi.object({
    jenis: Joi.string()
        .valid("Semua", "Pemasukan", "Pengeluaran", "Belum_Bayar", "Belum Lunas")
        .insensitive(),
    tanggal_mulai: Joi.date(),
    tanggal_akhir: Joi.date(),
    search: Joi.string().allow(""),
}).concat(paginationQuerySchema);

// Pengeluaran
export const postExpensePayloadSchema = Joi.object({
    id_kategori: Joi.number().integer().required(),
    metode_pembayaran: Joi.string().valid("Cash", "Transfer", "QRIS").required(),
    total_transaksi: Joi.number().positive().required(),
    status_pembayaran: Joi.string().valid("Belum_Bayar", "Lunas").required(),
    tanggal_transaksi: Joi.date().required(),
    deskripsi: Joi.string().allow("", null).optional(),
});

// Pemasukan
export const postIncomePayloadSchema = Joi.object({
    id_kategori: Joi.number().integer().required(),
    id_kunjungan: Joi.number().integer().allow(null).optional(),
    metode_pembayaran: Joi.string().valid("Cash", "Transfer", "QRIS").required(),
    total_transaksi: Joi.number().positive().optional(),
    status_pembayaran: Joi.string().valid("Belum_Bayar", "Lunas").required(),
    tanggal_transaksi: Joi.date().required(),
    deskripsi: Joi.string().allow("", null).optional(),
    item_penjualan: Joi.array()
        .items(
            Joi.object({
                id_produk: Joi.number().integer().required(),
                jumlah_item: Joi.number().integer().min(1).required(),
            })
        )
        .min(1)
        .optional(),
});
