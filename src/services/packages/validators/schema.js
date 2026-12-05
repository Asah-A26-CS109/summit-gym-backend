import Joi from "joi";

export const getPackagesQuerySchema = Joi.object({
    satuan_durasi: Joi.string().valid("Hari", "Bulan").insensitive(),
});

export const postPackagePayloadSchema = Joi.object({
    nama_paket: Joi.string().required(),
    durasi: Joi.number().integer().min(1).required(),
    satuan_durasi: Joi.string().valid("Hari", "Bulan").required(),
    harga: Joi.number().min(0).required(),
});

export const patchPackagePayloadSchema = Joi.object({
    nama_paket: Joi.string(),
    durasi: Joi.number().integer().min(1),
    satuan_durasi: Joi.string().valid("Hari", "Bulan"),
    harga: Joi.number().min(0),
}).min(1);
