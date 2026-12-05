
import db from "../config/database.js";

// Mengambil daftar anggota panitia suatu proker
export const getCommitteeMembers = async (req, res) => {
    try {
        const { programId } = req.params;

        const result = await db.query(
            `SELECT
                pc.id,
                pc.program_id,
                pc.user_id,
                pc.role_title,
                pc.created_at,
                u.full_name,
                u.email,
                u.role
             FROM program_committees pc
             JOIN users u ON pc.user_id = u.id
             WHERE pc.program_id = $1
             ORDER BY pc.created_at ASC`,
            [programId]
        );

        return res.status(200).json({
            success: true,
            data: result.rows,
        });
    } catch (error) {
        console.error("Get committee members error:", error);
        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
        });
    }
};

//menambah anggota panitia 

export const addCommitteeMember = async (req, res) => {
    try {
        const { programId } = req.params;
        const { user_id, role_title } = req.body;

        if (!user_id) {
            return res.status(400).json({
                success: false,
                message: "User ID wajib diisi",
            });
        }

        // Cek proker dan hak akses pemilik
        const programResult = await db.query(
            `SELECT id, program_scope, department_id, created_by
             FROM programs
             WHERE id = $1`,
            [programId]
        );

        if (programResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Program kerja tidak ditemukan",
            });
        }

        const program = programResult.rows[0];
        const { id, role, department_id } = req.user;

        const isOwner =
            (role === "departemen" &&
                program.program_scope === "department" &&
                String(department_id) === String(program.department_id)) ||
            (role === "sekum" &&
                (
                    program.program_scope === "executive" ||
                    String(program.created_by) === String(id)
                )) ||
            (role === "gub_wagub" &&
                program.program_scope === "executive" &&
                String(program.created_by) === String(id));

        if (!isOwner) {
            return res.status(403).json({
                success: false,
                message: "Kamu tidak memiliki akses mengelola panitia proker ini",
            });
        }

        // Pastikan user yang ditambahkan tersedia
        const userResult = await db.query(
            `SELECT id FROM users
             WHERE id = $1 AND is_active = TRUE`,
            [user_id]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Pengguna tidak ditemukan atau tidak aktif",
            });
        }

        // Tambahkan anggota panitia
        const result = await db.query(
            `INSERT INTO program_committees
                (program_id, user_id, role_title)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [programId, user_id, role_title || null]
        );

        return res.status(201).json({
            success: true,
            message: "Anggota panitia berhasil ditambahkan",
            data: result.rows[0],
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "Pengguna sudah terdaftar sebagai anggota panitia",
            });
        }

        console.error("Add committee member error:", error);
        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
        });
    }
};

//mengubah jabatan anggota panitia

export const updateCommitteeMember = async (req, res) => {
    try {
        const { programId, memberId } = req.params;
        const { role_title } = req.body;

        if (role_title === undefined) {
            return res.status(400).json({
                success: false,
                message: "Jabatan panitia wajib dikirim",
            });
        }

        // Cek kepemilikan proker
        const programResult = await db.query(
            `SELECT id, program_scope, department_id, created_by
             FROM programs
             WHERE id = $1`,
            [programId]
        );

        if (programResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Program kerja tidak ditemukan",
            });
        }

        const program = programResult.rows[0];
        const { id, role, department_id } = req.user;

        const isOwner =
            (role === "departemen" &&
                program.program_scope === "department" &&
                String(department_id) === String(program.department_id)) ||
            (role === "sekum" &&
                (
                    program.program_scope === "executive" ||
                    String(program.created_by) === String(id)
                )) ||
            (role === "gub_wagub" &&
                program.program_scope === "executive" &&
                String(program.created_by) === String(id));
        if (!isOwner) {
            return res.status(403).json({
                success: false,
                message: "Tidak memiliki akses mengelola panitia",
            });
        }

        const result = await db.query(
            `UPDATE program_committees
             SET role_title = $1
             WHERE id = $2 AND program_id = $3
             RETURNING *`,
            [role_title || null, memberId, programId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Anggota panitia tidak ditemukan",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Jabatan anggota berhasil diperbarui",
            data: result.rows[0],
        });

    } catch (error) {
        console.error("Update committee member error:", error);
        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
        });
    }
};

//menghapus anggota panitia.

export const deleteCommitteeMember = async (req, res) => {
    try {
        const { programId, memberId } = req.params;

        // Cek proker
        const programResult = await db.query(
            `SELECT id, program_scope, department_id, created_by
             FROM programs
             WHERE id = $1`,
            [programId]
        );

        if (programResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Program kerja tidak ditemukan",
            });
        }

        const program = programResult.rows[0];
        const { id, role, department_id } = req.user;

        const isOwner =
            (role === "departemen" &&
                program.program_scope === "department" &&
                String(department_id) === String(program.department_id)) ||
            (role === "sekum" &&
                (
                    program.program_scope === "executive" ||
                    String(program.created_by) === String(id)
                )) ||
            (role === "gub_wagub" &&
                program.program_scope === "executive" &&
                String(program.created_by) === String(id));

        if (!isOwner) {
            return res.status(403).json({
                success: false,
                message: "Tidak memiliki akses mengelola panitia",
            });
        }

        const result = await db.query(
            `DELETE FROM program_committees
             WHERE id = $1 AND program_id = $2
             RETURNING id`,
            [memberId, programId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Anggota panitia tidak ditemukan",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Anggota panitia berhasil dihapus",
        });

    } catch (error) {
        console.error("Delete committee member error:", error);
        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
        });
    }
};


