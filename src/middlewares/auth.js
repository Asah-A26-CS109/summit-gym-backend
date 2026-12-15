import crypto from "crypto";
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

export const verifyTokenOrCron = async (req, res, next) => {
    const cronHeader = req.headers["x-cron-secret"];

    if (cronHeader !== undefined) {
        const expected = process.env.CRON_SECRET;
        if (!expected) {
            return next(new AuthenticationError("CRON_SECRET belum dikonfigurasi di server"));
        }

        const a = Buffer.from(String(cronHeader));
        const b = Buffer.from(String(expected));
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
            return next(new AuthenticationError("Cron secret tidak valid"));
        }

        return next();
    }

    return verifyToken(req, res, next);
};

export const verifyTokenOrDashboardKey = async (req, res, next) => {
    const dashboardKey = req.headers["x-dashboard-key"];

    if (dashboardKey !== undefined) {
        const expected = process.env.DASHBOARD_API_KEY;
        if (!expected) {
            return next(new AuthenticationError("DASHBOARD_API_KEY belum dikonfigurasi di server"));
        }

        const a = Buffer.from(String(dashboardKey));
        const b = Buffer.from(String(expected));
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
            return next(new AuthenticationError("Dashboard API key tidak valid"));
        }

        return next();
    }

    return verifyToken(req, res, next);
};

export default verifyToken;