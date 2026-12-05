import db from "../config/database.js";

// GET: Mengambil riwayat approval suatu program kerja
export const getApprovalLogs = async (req, res) => {
    try {
        const { programId } = req.params;

        // Cek apakah program kerja tersedia
        const program = await db.query(
            `SELECT id FROM programs WHERE id = $1`,
            [programId]
        );

        if (program.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Program kerja tidak ditemukan",
            });
        }

        // Mengambil riwayat approval
        const result = await db.query(
            `SELECT
                al.id,
                al.program_id,
                al.reviewer_id,
                u.full_name AS reviewer_name,
                u.role AS reviewer_role,
                al.stage,
                al.action,
                al.notes,
                al.created_at
            FROM approval_logs al
            LEFT JOIN users u ON al.reviewer_id = u.id
            WHERE al.program_id = $1
            ORDER BY al.created_at ASC`,
            [programId]
        );

        return res.status(200).json({
            success: true,
            data: result.rows,
        });
    } catch (error) {
        console.error("Get approval logs error:", error);

        return res.status(500).json({
            success: false,
            message: "Gagal mengambil riwayat approval",
        });
    }
};