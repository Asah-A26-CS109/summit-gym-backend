import { supabase, createAuthClient } from "../../../config/db.js";
import AuthenticationError from "../../../exceptions/authentication-error.js";
import response from "../../../utils/response.js";

export const login = async (req, res, next) => {
    const { email, password } = req.validated;
    console.log(email, password);
    const authClient = createAuthClient();
    const { data, error } = await authClient.auth.signInWithPassword({
        email,
        password,
    });

    if (error) {
        console.error("Supabase login error:", error);
        return next(new AuthenticationError("Email atau password salah"));
    }

    return response(res, 200, "Login berhasil", {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
    })
};

export const refreshToken = async (req, res, next) => {
    const { refresh_token } = req.validated;

    const authClient = createAuthClient();
    const { data, error } = await authClient.auth.refreshSession({
        refresh_token: refresh_token,
    });

    if (error || !data.session) {
        return next(new AuthenticationError("Refresh token tidak valid atau sudah kadaluwarsa"));
    }

    return response(res, 200, "Token berhasil diperbarui", {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
    });
};

export const logout = async (req, res, next) => {
    const token = req.token;
    const { error } = await supabase.auth.admin.signOut(token, "local");

    if (error) {
        return next(new AuthenticationError("Logout gagal"));
    }

    return response(res, 200, "Logout berhasil");
};