import Joi from "joi";

import { paginationQuerySchema } from "../../../utils/pagination.js";

export const getMembersQuerySchema = Joi.object({
  nama: Joi.string().allow(""),
  status: Joi.string()
    .valid("Aktif", "Segera Berakhir", "Kadaluwarsa")
    .insensitive(),
  paket: Joi.string().allow(""),
  risiko_ai: Joi.string().allow(""),
}).concat(paginationQuerySchema);

export const postMemberPayloadSchema = Joi.object({
  // Jika sudah pernah berkunjung, cukup kirim id_pengunjung saja
  id_pengunjung: Joi.number().integer().optional(),

  // Wajib jika pengunjung baru (id_pengunjung tidak dikirim)
  nama_pengunjung: Joi.string().trim().when("id_pengunjung", {
    is: Joi.exist(),
    then: Joi.forbidden(),
    otherwise: Joi.required(),
  }),
  no_telp: Joi.string().regex(/^[0-9]+$/).trim().when("id_pengunjung", {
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

  // Tabel riwayat_membership
  id_paket: Joi.number().integer().required(),
  tanggal_mulai: Joi.date().required(),

  // Tabel transaksi
  metode_pembayaran: Joi.string().valid("Cash", "Transfer", "QRIS").required(),
  status_pembayaran: Joi.string().valid("Belum_Bayar", "Lunas").required(),
});

export const patchMemberPayloadSchema = Joi.object({
  // Tabel pengunjung
  nama_pengunjung: Joi.string(),
  no_telp: Joi.string().regex(/^[0-9]+$/),
  jenis_kelamin: Joi.string().valid("Laki-Laki", "Wanita"),
  alamat_pengunjung: Joi.string(),

  // Tabel riwayat_membership (tidak bisa ubah paket di edit member)
  id_riwayat_membership: Joi.number().integer(),
  tanggal_mulai: Joi.date(),
}).min(1);

export const upgradeMemberPayloadSchema = Joi.object({
  id_membership: Joi.number().integer().required(),
  metode_pembayaran: Joi.string().valid("Cash", "Transfer", "QRIS").required(),
  status_pembayaran: Joi.string().valid("Belum_Bayar", "Lunas").required(),
})