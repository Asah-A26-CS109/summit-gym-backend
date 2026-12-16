import response from "../utils/response.js";
import ClientError from "../exceptions/client-error.js";

const ErrorHandler = (err, req, res, next) => {
    if (err instanceof ClientError) {
        return response(res, err.statusCode, err.message, null);
    }

    if (err.isJoi) {
        console.log(err.details);
        return response(res, 400, err.details[0].message, null);
    }

    if (err.code === "23505") {
        const detailText = `${err.message || ""} ${err.details || ""}`.toLowerCase();
        const duplicateMessage = detailText.includes("no_telp")
            ? "Nomor telepon sudah terdaftar"
            : "Data sudah terdaftar (duplikat)";
        return response(res, 409, duplicateMessage, null);
    }

    const status = err.statusCode || err.status || 500;
    const message =
        status === 500 && !err.statusCode
            ? "Terjadi kesalahan pada server, silakan coba lagi nanti"
            : err.message || "Terjadi kesalahan pada server, silakan coba lagi nanti";

    console.error("Unhandled error:", err);
    return response(res, status, message, null);
};

export default ErrorHandler;