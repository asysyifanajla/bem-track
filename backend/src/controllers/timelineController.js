
import db from "../config/database.js";

//mengambil daftar agenda/timeline berdasarkan proker

export const getProgramTimelines = async (req, res) => {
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

        // Ambil seluruh timeline proker
        const result = await db.query(
            `SELECT
                id,
                program_id,
                created_by,
                title,
                timeline_type,
                start_date,
                end_date,
                location,
                created_at
             FROM event_timelines
             WHERE program_id = $1
             ORDER BY start_date ASC`,
            [programId]
        );

        return res.status(200).json({
            success: true,
            data: result.rows,
        });

    } catch (error) {
        console.error("Get program timelines error:", error);
        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
        });
    }
};

//menambahkan agenda baru ke timeline proker

export const addProgramTimeline = async (req, res) => {
    try {
        const { programId } = req.params;
        const {
            title,
            timeline_type,
            start_date,
            end_date,
            location,
        } = req.body;

        // Validasi input wajib
        if (!title || !start_date) {
            return res.status(400).json({
                success: false,
                message: "Nama agenda dan tanggal mulai wajib diisi",
            });
        }

        // Validasi tanggal
        const startDate = new Date(start_date);
        const endDate = end_date ? new Date(end_date) : null;

        if (
            Number.isNaN(startDate.getTime()) ||
            (endDate && Number.isNaN(endDate.getTime()))
        ) {
            return res.status(400).json({
                success: false,
                message: "Format tanggal tidak valid",
            });
        }

        if (endDate && endDate < startDate) {
            return res.status(400).json({
                success: false,
                message: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai",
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
                message: "Tidak memiliki akses mengelola timeline proker",
            });
        }

        // Tambahkan agenda
        const result = await db.query(
            `INSERT INTO event_timelines
                (program_id, created_by, title, timeline_type, start_date, end_date, location)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [
                programId,
                id,
                title,
                timeline_type || null,
                start_date,
                end_date,
                location || null,
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Agenda berhasil ditambahkan",
            data: result.rows[0],
        });

    } catch (error) {
        console.error("Add program timeline error:", error);
        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
        });
    }
};

//memperbarui agenda timeline

export const updateProgramTimeline = async (req, res) => {
    try {
        const { programId, timelineId } = req.params;
        const {
            title,
            timeline_type,
            start_date,
            end_date,
            location,
        } = req.body;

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
                message: "Tidak memiliki akses mengelola timeline proker",
            });
        }

        // Cek agenda yang akan diperbarui
        const timelineResult = await db.query(
            `SELECT * FROM event_timelines
             WHERE id = $1 AND program_id = $2`,
            [timelineId, programId]
        );

        if (timelineResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Agenda tidak ditemukan",
            });
        }

        const current = timelineResult.rows[0];

        // Gunakan data lama jika field tidak dikirim
        const newTitle = title === undefined ? current.title : title;
        const newType = timeline_type === undefined
            ? current.timeline_type
            : timeline_type;
        const newStartDate = start_date === undefined
            ? current.start_date
            : start_date;
        const newEndDate = end_date === undefined
            ? current.end_date
            : end_date;
        const newLocation = location === undefined
            ? current.location
            : location;

        if (!newTitle || !String(newTitle).trim()) {
            return res.status(400).json({
                success: false,
                message: "Nama agenda wajib diisi",
            });
        }

        // Validasi tanggal
        const startDate = new Date(newStartDate);
        const endDate = newEndDate ? new Date(newEndDate) : null;

        if (
            Number.isNaN(startDate.getTime()) ||
            (endDate && Number.isNaN(endDate.getTime()))
        ) {
            return res.status(400).json({
                success: false,
                message: "Format tanggal tidak valid",
            });
        }

        if (endDate && endDate < startDate) {
            return res.status(400).json({
                success: false,
                message: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai",
            });
        }

        const result = await db.query(
            `UPDATE event_timelines
             SET title = $1,
                 timeline_type = $2,
                 start_date = $3,
                 end_date = $4,
                 location = $5
             WHERE id = $6 AND program_id = $7
             RETURNING *`,
            [
                newTitle,
                newType,
                newStartDate,
                newEndDate,
                newLocation,
                timelineId,
                programId,
            ]
        );

        return res.status(200).json({
            success: true,
            message: "Agenda berhasil diperbarui",
            data: result.rows[0],
        });

    } catch (error) {
        console.error("Update program timeline error:", error);
        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
        });
    }
};

//menghapus agenda timeline

export const deleteProgramTimeline = async (req, res) => {
    try {
        const { programId, timelineId } = req.params;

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
                message: "Tidak memiliki akses mengelola timeline proker",
            });
        }

        const result = await db.query(
            `DELETE FROM event_timelines
             WHERE id = $1 AND program_id = $2
             RETURNING id`,
            [timelineId, programId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Agenda tidak ditemukan",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Agenda berhasil dihapus",
        });

    } catch (error) {
        console.error("Delete program timeline error:", error);
        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
        });
    }
};
