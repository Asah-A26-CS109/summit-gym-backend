import Joi from "joi";

export const predictMembersPayloadSchema = Joi.object({
    tanggal_acuan: Joi.string()
        .pattern(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
});

export const generateDraftPayloadSchema = Joi.object({
    id_membership: Joi.number().integer().required(),
    tanggal_acuan: Joi.string()
        .pattern(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
});
