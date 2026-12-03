import Joi from "joi";

export const postMemberPayloadSchema = Joi.object({
    // Tabel pengunjung
    nama_lengkap: Joi.string().required(),
    no_telp: Joi.string().required(),
    gender: Joi.string().valid("Laki-laki", "Wanita").required(),
    alamat: Joi.string().required(),

    // Tabel riwayat_membership
    id_paket : Joi.number().required(),
    status_membership : Joi.string().valid("Aktif", "Segera Berakhir", "Kadaluwarsa").optional(),
    tanggal_mulai : Joi.date().optional(),
    tanggal_akhir : Joi.date().optional(),

    // Tabel transaksi
    metode_pembayaran: Joi.string().valid("Cash", "Transfer", "QRIS").required(),
    status_pembayaran: Joi.string().valid("Belum_Bayar", "Lunas").required(),
}); 
