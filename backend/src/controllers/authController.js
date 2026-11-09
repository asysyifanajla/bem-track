
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import db from "../config/database.js";

// LOGIN
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validasi input
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email dan password wajib diisi",
            });
        }

        // Cari user berdasarkan email
        const result = await db.query(
            `SELECT id, department_id, full_name, email,
                    password_hash, role, is_active
             FROM users
             WHERE email = $1`,
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Email atau password salah",
            });
        }

        const user = result.rows[0];

        // Periksa status akun
        if (!user.is_active) {
            return res.status(403).json({
                success: false,
                message: "Akun tidak aktif",
            });
        }

        // Verifikasi password
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Email atau password salah",
            });
        }

        // Buat JWT
        const token = jwt.sign(
            {
                id: user.id,
                role: user.role,
                department_id: user.department_id,
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        // Kirim respons login
        return res.status(200).json({
            success: true,
            message: "Login berhasil",
            token,
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                role: user.role,
                department_id: user.department_id,
            },
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
        });
    }
};


// GET PROFILE
export const getProfile = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT id, full_name, email, role, department_id
             FROM users
             WHERE id = $1 AND is_active = TRUE`,
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User tidak ditemukan atau tidak aktif",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Berhasil mengambil profil",
            user: result.rows[0],
        });

    } catch (error) {
        console.error("Profile error:", error);

        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
        });
    }
};
