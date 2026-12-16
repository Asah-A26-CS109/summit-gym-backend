import Joi from "joi";
import { paginationQuerySchema } from "../../../utils/pagination.js";

export const getProductsQuerySchema = Joi.object({
    kategori: Joi.string().valid("Semua", "Makanan", "Minuman").insensitive(),
    nama: Joi.string().allow(""),
}).concat(paginationQuerySchema);

export const postProductPayloadSchema = Joi.object({
    nama_produk: Joi.string().trim().required(),
    kategori_produk: Joi.string().valid("Makanan", "Minuman").required(),
    harga_produk: Joi.number().min(0).required(),
    stok: Joi.number().integer().min(0).required(),
});

export const patchProductPayloadSchema = Joi.object({
    nama_produk: Joi.string().trim(),
    kategori_produk: Joi.string().valid("Makanan", "Minuman"),
    harga_produk: Joi.number().min(0),
    stok: Joi.number().integer().min(0),
}).min(1);
