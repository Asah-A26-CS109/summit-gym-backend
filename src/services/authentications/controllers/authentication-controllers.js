import supabase from "../../../config/db.js";
import AuthenticationError from "../../../exceptions/authentication-error.js";
import response from "../../../utils/response.js";

export const login = async (req, res, next) => {
    const { email, password } = req.validated;

    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
    });

    if (error) {
        return next(new AuthenticationError("Email atau password salah"));
    }

    return response(res, 200, "Login berhasil", {
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
    })
};

export const logout = async (req, res, next) => {
    const token = req.token;
    const { error } = await supabase.auth.admin.signOut(token, "local");

    if (error) {
        return next(new AuthenticationError("Logout gagal"));
    }

    return response(res, 200, "Logout berhasil");
};