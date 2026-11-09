
import db from "../config/database.js";

// Menampilkan semua departemen
export const getDepartments = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT id, name, code, description, created_at
             FROM departments
             ORDER BY name ASC`
        );

        return res.status(200).json({
            success: true,
            message: "Berhasil mengambil data departemen",
            total: result.rows.length,
            departments: result.rows,
        });
    } catch (error) {
        console.error("Get departments error:", error);

        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
        });
    }
};
