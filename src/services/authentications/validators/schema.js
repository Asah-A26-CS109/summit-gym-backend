import Joi from "joi";

export const postAuthenticationPayloadSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
});

export const putAuthenticationPayloadSchema = Joi.object({
    refresh_token: Joi.string().required(),
});