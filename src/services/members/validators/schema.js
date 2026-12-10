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
  // Tabel pengunjung
  nama_pengunjung: Joi.string().required(),
  no_telp: Joi.string().required(),
  jenis_kelamin: Joi.string().valid("Laki-Laki", "Wanita").required(),
  alamat_pengunjung: Joi.string().required(),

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
  no_telp: Joi.string(),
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