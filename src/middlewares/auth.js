import { supabase } from "../config/db.js";
import AuthenticationError from "../exceptions/authentication-error.js";

const verifyToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer")
        ? authHeader.split(" ")[1]
        : null;

    if (!token) {
        return next(new AuthenticationError("Token tidak ditemukan"));
    }

    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
        return next(new AuthenticationError("Token tidak valid atau sudah kadaluwarsa"));
    }

    req.user = data.user
    req.token = token;

    return next();
}

export default verifyToken;