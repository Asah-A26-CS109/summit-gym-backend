import { supabase } from "../../../config/db.js";
import NotFoundError from "../../../exceptions/not-found-error.js";
import response from "../../../utils/response.js";

export const getAllPackages = async (req, res, next) => {
    const { satuan_durasi } = req.validated;

    let query = supabase.from("paket").select("*");

    if (satuan_durasi) {
        const formatted =
            satuan_durasi.charAt(0).toUpperCase() +
            satuan_durasi.slice(1).toLowerCase();
        query = query.eq("satuan_durasi", formatted);
    }

    const { data, error } = await query;

    if (error) {
        return next(error);
    }

    return response(res, 200, "Data seluruh paket berhasil diambil", data);
};

export const addNewPackage = async (req, res, next) => {
    const { data, error } = await supabase
        .from("paket")
        .insert(req.validated)
        .select()
        .single();

    if (error) return next(error);

    return response(res, 201, "Paket berhasil ditambahkan", data);
};

export const updatePackageById = async (req, res, next) => {
    const { id } = req.params;

    const { data, error } = await supabase
        .from("paket")
        .update(req.validated)
        .eq("id_paket", id)
        .select()
        .maybeSingle();

    if (error) return next(error);

    if (!data) {
        return next(new NotFoundError("Paket tidak ditemukan"));
    }

    return response(res, 200, "Paket berhasil diperbarui", data);
};

export const deletePackageById = async (req, res, next) => {
    const { id } = req.params;

    const { data, error } = await supabase
        .from("paket")
        .delete()
        .eq("id_paket", id)
        .select()
        .maybeSingle();

    if (error) return next(error);

    if (!data) {
        return next(new NotFoundError("Paket tidak ditemukan"));
    }

    return response(res, 200, "Paket berhasil dihapus", data);
};
