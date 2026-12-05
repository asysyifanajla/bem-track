import db from "../config/database.js";

// GET: Mengambil notifikasi milik pengguna yang sedang login
export const getNotifications = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT
                id,
                recipient_id,
                title,
                message,
                reference_type,
                reference_id,
                is_read,
                created_at
            FROM notifications
            WHERE recipient_id = $1
            ORDER BY created_at DESC`,
            [req.user.id]
        );

        return res.status(200).json({
            success: true,
            data: result.rows,
        });
    } catch (error) {
        console.error("Get notifications error:", error);
        return res.status(500).json({
            success: false,
            message: "Gagal mengambil notifikasi",
        });
    }
};

// PATCH: Menandai notifikasi sebagai sudah dibaca
export const markNotificationAsRead = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            `UPDATE notifications
            SET is_read = TRUE
            WHERE id = $1 AND recipient_id = $2
            RETURNING *`,
            [id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Notifikasi tidak ditemukan",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notifikasi berhasil ditandai sudah dibaca",
            data: result.rows[0],
        });
    } catch (error) {
        console.error("Mark notification as read error:", error);
        return res.status(500).json({
            success: false,
            message: "Gagal memperbarui status notifikasi",
        });
    }
};

// DELETE: Menghapus notifikasi
export const deleteNotification = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            `DELETE FROM notifications
            WHERE id = $1 AND recipient_id = $2
            RETURNING id`,
            [id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Notifikasi tidak ditemukan",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notifikasi berhasil dihapus",
        });
    } catch (error) {
        console.error("Delete notification error:", error);
        return res.status(500).json({
            success: false,
            message: "Gagal menghapus notifikasi",
        });
    }
};