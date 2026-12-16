import { supabase } from "../../../config/db.js";
import NotFoundError from "../../../exceptions/not-found-error.js";
import response from "../../../utils/response.js";

const formatProduct = (item) => {
    const stok = Number(item.stok ?? 0);
    let status_stok = "Tersedia";
    if (stok === 0) {
        status_stok = "Habis";
    } else if (stok <= 10) {
        status_stok = "Stok Menipis";
    }

    return {
        id_produk: item.id_produk,
        kode_produk: `PRD-${String(item.id_produk).padStart(3, "0")}`,
        nama_produk: item.nama_produk,
        kategori_produk: item.kategori_produk,
        harga_produk: Number(item.harga_produk),
        stok,
        status_stok,
    };
};

export const getAllProducts = async (req, res, next) => {
    const { kategori, nama, page } = req.validated;

    const { data, error } = await supabase
        .from("produk")
        .select("id_produk, nama_produk, kategori_produk, harga_produk, stok")
        .order("id_produk", { ascending: true });

    if (error) return next(error);

    const allProducts = data.map(formatProduct);

    // Hitung 3 summary card dari seluruh produk (sebelum filter tab/search)
    const summary = {
        total_produk: allProducts.length,
        total_stok: allProducts.reduce((sum, item) => sum + item.stok, 0),
        jumlah_kategori: new Set(allProducts.map((item) => item.kategori_produk)).size,
    };

    let filteredProducts = allProducts;

    if (kategori && kategori.toLowerCase().trim() !== "semua") {
        const targetKategori = kategori.toLowerCase().trim();
        filteredProducts = filteredProducts.filter(
            (item) => item.kategori_produk?.toLowerCase() === targetKategori
        );
    }

    if (nama) {
        const keyword = nama.toLowerCase().trim();
        filteredProducts = filteredProducts.filter((item) =>
            item.nama_produk?.toLowerCase().includes(keyword)
        );
    }

    // Pagination
    const limit = 8;
    const totalData = filteredProducts.length;
    const totalPages = Math.ceil(totalData / limit);
    const startIndex = (page - 1) * limit;
    const paginatedProducts = filteredProducts.slice(startIndex, startIndex + limit);

    return response(res, 200, "Data seluruh produk berhasil diambil", {
        summary,
        products: paginatedProducts,
        pagination: {
            page,
            limit,
            total_data: totalData,
            total_pages: totalPages,
        },
    });
};

export const addNewProduct = async (req, res, next) => {
    const { data, error } = await supabase
        .from("produk")
        .insert(req.validated)
        .select("id_produk, nama_produk, kategori_produk, harga_produk, stok")
        .single();

    if (error) return next(error);

    return response(res, 201, "Produk berhasil ditambahkan", formatProduct(data));
};

export const updateProductById = async (req, res, next) => {
    const { id } = req.params;

    const { data, error } = await supabase
        .from("produk")
        .update(req.validated)
        .eq("id_produk", id)
        .select("id_produk, nama_produk, kategori_produk, harga_produk, stok")
        .maybeSingle();

    if (error) return next(error);
    if (!data) {
        return next(new NotFoundError("Produk tidak ditemukan"));
    }

    return response(res, 200, "Produk berhasil diperbarui", formatProduct(data));
};

export const deleteProductById = async (req, res, next) => {
    const { id } = req.params;

    const { data, error } = await supabase
        .from("produk")
        .delete()
        .eq("id_produk", id)
        .select("id_produk, nama_produk, kategori_produk, harga_produk, stok")
        .maybeSingle();

    if (error) return next(error);
    if (!data) {
        return next(new NotFoundError("Produk tidak ditemukan"));
    }

    return response(res, 200, "Produk berhasil dihapus", formatProduct(data));
};
