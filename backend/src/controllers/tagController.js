
import db from "../config/database.js";

// Daftar kategori yang diperbolehkan
const allowedCategories = [
    "Organizational Development & Cadreization",
    "Education, Training & Career",
    "Social, Community Service & External Relations",
    "Media, Information & Publication",
    "Strategic Administration & Finance",
];

//mengambil daftar tag berdasarkan proker

export const getProgramTags = async (req, res) => {
    try {
        const { programId } = req.params;

        // Pastikan proker tersedia
        const programResult = await db.query(
            `SELECT id FROM programs WHERE id = $1`,
            [programId]
        );

        if (programResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Program kerja tidak ditemukan",
            });
        }

        // Ambil seluruh tag proker
        const result = await db.query(
            `SELECT
                id,
                program_id,
                category_name,
                confidence_score,
                is_auto_tagged,
                created_at
             FROM program_tags
             WHERE program_id = $1
             ORDER BY created_at ASC`,
            [programId]
        );

        return res.status(200).json({
            success: true,
            data: result.rows,
        });

    } catch (error) {
        console.error("Get program tags error:", error);
        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
        });
    }
};

//menambahkan tag secara manual

export const addProgramTag = async (req, res) => {
    try {
        const { programId } = req.params;
        const { category_name } = req.body;

        if (!category_name) {
            return res.status(400).json({
                success: false,
                message: "Nama kategori wajib diisi",
            });
        }

        if (!allowedCategories.includes(category_name)) {
            return res.status(400).json({
                success: false,
                message: "Kategori tidak valid",
            });
        }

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
                message: "Tidak memiliki akses mengelola tag proker",
            });
        }

        // Tambahkan tag manual
        const result = await db.query(
            `INSERT INTO program_tags
                (program_id, category_name, confidence_score, is_auto_tagged)
             VALUES ($1, $2, NULL, FALSE)
             RETURNING *`,
            [programId, category_name]
        );

        return res.status(201).json({
            success: true,
            message: "Tag berhasil ditambahkan",
            data: result.rows[0],
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "Kategori ini sudah terdaftar pada proker",
            });
        }

        console.error("Add program tag error:", error);
        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
        });
    }
};

//memperbarui kategori tag

export const updateProgramTag = async (req, res) => {
    try {
        const { programId, tagId } = req.params;
        const { category_name } = req.body;

        if (!category_name) {
            return res.status(400).json({
                success: false,
                message: "Nama kategori wajib diisi",
            });
        }

        if (!allowedCategories.includes(category_name)) {
            return res.status(400).json({
                success: false,
                message: "Kategori tidak valid",
            });
        }

        // Cek proker dan hak akses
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
                message: "Tidak memiliki akses mengelola tag proker",
            });
        }

        const result = await db.query(
            `UPDATE program_tags
             SET category_name = $1,
                 confidence_score = NULL,
                 is_auto_tagged = FALSE
             WHERE id = $2 AND program_id = $3
             RETURNING *`,
            [category_name, tagId, programId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Tag tidak ditemukan",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Tag berhasil diperbarui",
            data: result.rows[0],
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "Kategori ini sudah terdaftar pada proker",
            });
        }

        console.error("Update program tag error:", error);
        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
        });
    }
};

//menghapus tag proker

export const deleteProgramTag = async (req, res) => {
    try {
        const { programId, tagId } = req.params;

        // Cek proker dan hak akses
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
                message: "Tidak memiliki akses mengelola tag proker",
            });
        }

        const result = await db.query(
            `DELETE FROM program_tags
             WHERE id = $1 AND program_id = $2
             RETURNING id`,
            [tagId, programId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Tag tidak ditemukan",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Tag berhasil dihapus",
        });

    } catch (error) {
        console.error("Delete program tag error:", error);
        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
        });
    }
};
