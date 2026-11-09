
export const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        // Pastikan user sudah terautentikasi
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Autentikasi diperlukan",
            });
        }

        // Periksa apakah role pengguna diizinkan
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Kamu tidak memiliki akses ke fitur ini",
            });
        }

        next();
    };
};
