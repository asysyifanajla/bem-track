
import db from "../config/database.js";
import supabase from "../config/supabase.js";
import { randomUUID } from "node:crypto";

// Nama bucket Supabase
const bucketName = process.env.SUPABASE_BUCKET;


// Menampilkan daftar seluruh program kerja
export const getPrograms = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT
                p.id,
                p.title,
                p.description,
                p.program_scope,
                p.current_status,
                p.current_stage,
                CASE
                    WHEN $1 = 'departemen'
                    AND p.department_id IS DISTINCT FROM $2
                    THEN NULL
                    ELSE p.total_budget
                END AS total_budget,
                p.department_id,
                d.name AS department_name,
                u.full_name AS created_by_name,
                p.created_at,
                p.updated_at
             FROM programs p
             LEFT JOIN departments d ON p.department_id = d.id
             LEFT JOIN users u ON p.created_by = u.id
             ORDER BY p.created_at DESC`,
            [req.user.role, req.user.department_id]
        );

        return res.status(200).json({
            success: true,
            message: "Berhasil mengambil data program kerja",
            total: result.rows.length,
            programs: result.rows,
        });

    } catch (error) {
        console.error("Get programs error:", error);

        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
        });
    }
};


// Menampilkan detail program kerja
export const getProgramById = async (req, res) => {
    try {
        const { id } = req.params;

        const programResult = await db.query(
            `SELECT
                p.id,
                p.title,
                p.description,
                p.program_scope,
                p.current_status,
                p.current_stage,
                p.total_budget,
                p.department_id,
                d.name AS department_name,
                u.full_name AS created_by_name,
                p.proposal_url,
                p.rab_url,
                p.created_at,
                p.updated_at
             FROM programs p
             LEFT JOIN departments d ON p.department_id = d.id
             LEFT JOIN users u ON p.created_by = u.id
             WHERE p.id = $1`,
            [id]
        );

        if (programResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Program kerja tidak ditemukan",
            });
        }

        const program = programResult.rows[0];
        const { role, department_id } = req.user;

        const isOwner =
            (role === "departemen" &&
                program.program_scope === "department" &&
                department_id === program.department_id) ||
            (role === "sekum" &&
                program.program_scope === "executive");

        const canViewFullDetail =
            role !== "departemen" || isOwner;

        const canManageProgram = isOwner;
        const canVerifyAdministration = role === "sekum";
        const canVerifyBudget = role === "bendum";
        const canApproveExecutive = role === "gub_wagub";

        const canUploadFinalDocument =
            isOwner ||
            role === "sekum" ||
            role === "bendum";

        let documents = [];

        if (canViewFullDetail) {
            const documentResult = await db.query(
                `SELECT
                    id,
                    title,
                    scope,
                    document_type,
                    file_url,
                    file_size,
                    requires_verif,
                    created_at
                 FROM documents
                 WHERE program_id = $1
                 ORDER BY created_at DESC`,
                [id]
            );

            documents = documentResult.rows;
        }

        const visibleProgram = { ...program };

        if (!canViewFullDetail) {
            delete visibleProgram.total_budget;
            delete visibleProgram.proposal_url;
            delete visibleProgram.rab_url;
        }

        return res.status(200).json({
            success: true,
            message: "Berhasil mengambil detail program kerja",
            access: {
                is_owner: isOwner,
                can_view_full_detail: canViewFullDetail,
                can_manage_program: canManageProgram,
                can_upload_final_document: canUploadFinalDocument,
                can_verify_administration: canVerifyAdministration,
                can_verify_budget: canVerifyBudget,
                can_approve_executive: canApproveExecutive,
            },
            program: visibleProgram,
            documents,
        });

    } catch (error) {
        console.error("Get program detail error:", error);

        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
        });
    }
};


// Membuat program kerja baru beserta dokumen RAB
export const createProgram = async (req, res) => {
    let client;
    let uploadedFilePath = null;
    let fileUploaded = false;

    try {
        const {
            title,
            description,
            department_id,
            start_date,
            end_date,
            location,
        } = req.body;

        const {
            id: userId,
            role,
            department_id: userDepartmentId,
        } = req.user;

        // Validasi role
        if (!["departemen", "sekum"].includes(role)) {
            return res.status(403).json({
                success: false,
                message: "Kamu tidak memiliki akses untuk membuat proker.",
            });
        }

        // Validasi data wajib
        if (
            !title?.trim() ||
            !description?.trim() ||
            !start_date ||
            !location?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Judul, deskripsi, tanggal mulai, dan tempat acara wajib diisi.",
            });
        }

        // Validasi file RAB
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Dokumen RAB wajib diunggah.",
            });
        }

        if (title.trim().length > 200) {
            return res.status(400).json({
                success: false,
                message: "Judul proker maksimal 200 karakter.",
            });
        }

        // Validasi tanggal
        const isValidDate = (value) => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
                return false;
            }

            const date = new Date(`${value}T00:00:00.000Z`);

            return (
                !Number.isNaN(date.getTime()) &&
                date.toISOString().slice(0, 10) === value
            );
        };

        if (!isValidDate(start_date)) {
            return res.status(400).json({
                success: false,
                message: "Format tanggal mulai tidak valid.",
            });
        }

        if (end_date && !isValidDate(end_date)) {
            return res.status(400).json({
                success: false,
                message: "Format tanggal selesai tidak valid.",
            });
        }

        if (end_date && end_date < start_date) {
            return res.status(400).json({
                success: false,
                message: "Tanggal selesai tidak boleh sebelum tanggal mulai.",
            });
        }

        // Menentukan departemen dan scope proker
        let programScope;
        let programDepartmentId;

        if (role === "departemen") {
            if (!userDepartmentId) {
                return res.status(400).json({
                    success: false,
                    message: "Akun departemen belum memiliki departemen.",
                });
            }

            programScope = "department";
            programDepartmentId = userDepartmentId;

        } else {
            if (!department_id) {
                return res.status(400).json({
                    success: false,
                    message: "Departemen pelaksana wajib dipilih.",
                });
            }

            if (department_id === "executive") {
                programScope = "executive";
                programDepartmentId = null;

            } else {
                const departmentResult = await db.query(
                    "SELECT id FROM departments WHERE id = $1",
                    [department_id]
                );

                if (departmentResult.rows.length === 0) {
                    return res.status(400).json({
                        success: false,
                        message: "Departemen pelaksana tidak ditemukan.",
                    });
                }

                programScope = "department";
                programDepartmentId = department_id;
            }
        }

        // Menyiapkan file RAB
        const fileExtension = req.file.originalname
            .split(".")
            .pop()
            .toLowerCase();

        const programId = randomUUID();

        uploadedFilePath =
            `programs/${programId}/rab.${fileExtension}`;

        client = await db.connect();

        await client.query("BEGIN");

        // Membuat data program kerja
        await client.query(
            `INSERT INTO programs (
                id,
                department_id,
                created_by,
                program_scope,
                title,
                description,
                current_status,
                current_stage
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
                programId,
                programDepartmentId,
                userId,
                programScope,
                title.trim(),
                description.trim(),
                "pending_bendum",
                "bendum",
            ]
        );

        // Membuat agenda pelaksanaan proker
        await client.query(
            `INSERT INTO event_timelines (
                program_id,
                created_by,
                title,
                timeline_type,
                start_date,
                end_date,
                location
            )
            VALUES (
                $1,
                $2,
                $3,
                'pelaksanaan',
                $4::date::timestamp,
                $5::date::timestamp,
                $6
            )`,
            [
                programId,
                userId,
                `Pelaksanaan ${title.trim()}`,
                start_date,
                end_date || null,
                location.trim(),
            ]
        );

        // Upload RAB ke Supabase Storage
        const { error: uploadError } = await supabase.storage
            .from(bucketName)
            .upload(uploadedFilePath, req.file.buffer, {
                contentType: req.file.mimetype,
                upsert: false,
            });

        if (uploadError) {
            throw uploadError;
        }

        fileUploaded = true;

        // Menyimpan metadata RAB ke PostgreSQL
        await client.query(
            `INSERT INTO documents (
                program_id,
                uploaded_by,
                title,
                scope,
                document_type,
                file_url,
                file_size,
                requires_verif
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
                programId,
                userId,
                req.file.originalname,
                "program",
                "rab",
                uploadedFilePath,
                req.file.size,
                true,
            ]
        );

        // Menyimpan lokasi RAB pada tabel programs
        await client.query(
            `UPDATE programs
             SET rab_url = $1
             WHERE id = $2`,
            [uploadedFilePath, programId]
        );

        await client.query("COMMIT");

        // Mengambil data program terbaru
        const programResult = await db.query(
            `SELECT * FROM programs WHERE id = $1`,
            [programId]
        );

        return res.status(201).json({
            success: true,
            message: "Program kerja dan dokumen RAB berhasil dibuat.",
            program: programResult.rows[0],
            rab: {
                file_name: req.file.originalname,
                file_size: req.file.size,
                file_path: uploadedFilePath,
            },
        });

    } catch (error) {
        console.error("Create program error:", error);

        if (client) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error("Rollback error:", rollbackError);
            }
        }

        // Membersihkan file jika transaksi database gagal
        if (fileUploaded && uploadedFilePath) {
            const { error: removeError } = await supabase.storage
                .from(bucketName)
                .remove([uploadedFilePath]);

            if (removeError) {
                console.error("Storage cleanup error:", removeError);
            }
        }

        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan saat membuat program kerja.",
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};
// Verifikasi RAB oleh Bendum
export const verifyRab = async (req, res) => {
    let client;

    try {
        const { id } = req.params;
        const { action, notes } = req.body;
        const reviewerId = req.user.id;

        // Validasi keputusan
        if (!["approved", "revision"].includes(action)) {
            return res.status(400).json({
                success: false,
                message: "Keputusan harus berupa approved atau revision.",
            });
        }

        // Catatan wajib jika meminta revisi
        if (action === "revision" && !notes?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Catatan revisi wajib diisi.",
            });
        }

        client = await db.connect();
        await client.query("BEGIN");

        // Mengambil data proker dan mengunci baris selama verifikasi
        const programResult = await client.query(
            `SELECT id, title, created_by, current_status, current_stage
             FROM programs
             WHERE id = $1
             FOR UPDATE`,
            [id]
        );

        if (programResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Program kerja tidak ditemukan.",
            });
        }

        const program = programResult.rows[0];

        // Memastikan proker sedang berada di tahap verifikasi Bendum
        if (
            program.current_stage !== "bendum" ||
            !["pending_bendum", "revision_bendum"].includes(
                program.current_status
            )
        ) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                success: false,
                message: "Program kerja tidak sedang menunggu verifikasi RAB.",
            });
        }

        // Memastikan dokumen RAB tersedia
        const rabResult = await client.query(
            `SELECT id
             FROM documents
             WHERE program_id = $1
             AND document_type = 'rab'
             LIMIT 1`,
            [id]
        );

        if (rabResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                success: false,
                message: "Dokumen RAB belum tersedia.",
            });
        }

        let newStatus;
        let newStage;
        let notificationTitle;
        let notificationMessage;

        if (action === "approved") {
            newStatus = "pending_sekum";
            newStage = "sekum";

            notificationTitle = "RAB Disetujui";
            notificationMessage =
                `RAB untuk program kerja "${program.title}" telah disetujui Bendum. Silakan unggah dokumen proposal.`;

            // RAB sudah lolos verifikasi
            await client.query(
                `UPDATE documents
                 SET requires_verif = false
                 WHERE program_id = $1
                 AND document_type = 'rab'`,
                [id]
            );

        } else {
            newStatus = "revision_bendum";
            newStage = "bendum";

            notificationTitle = "Revisi RAB";
            notificationMessage =
                `RAB untuk program kerja "${program.title}" perlu diperbaiki. Catatan: ${notes.trim()}`;
        }

        // Memperbarui status proker
        await client.query(
            `UPDATE programs
             SET current_status = $1,
                 current_stage = $2
             WHERE id = $3`,
            [newStatus, newStage, id]
        );

        // Menyimpan riwayat verifikasi
        await client.query(
            `INSERT INTO approval_logs (
                program_id,
                reviewer_id,
                stage,
                action,
                notes
            )
            VALUES ($1, $2, $3, $4, $5)`,
            [
                id,
                reviewerId,
                "bendum",
                action,
                notes?.trim() || null,
            ]
        );

        // Mengirim notifikasi kepada pembuat proker
        await client.query(
            `INSERT INTO notifications (
                recipient_id,
                title,
                message,
                reference_type,
                reference_id
            )
            VALUES ($1, $2, $3, $4, $5)`,
            [
                program.created_by,
                notificationTitle,
                notificationMessage,
                "program",
                id,
            ]
        );

        await client.query("COMMIT");

        return res.status(200).json({
            success: true,
            message:
                action === "approved"
                    ? "RAB berhasil disetujui."
                    : "RAB dikembalikan untuk revisi.",
            verification: {
                program_id: id,
                action,
                current_status: newStatus,
                current_stage: newStage,
                notes: notes?.trim() || null,
            },
        });

    } catch (error) {
        console.error("Verify RAB error:", error);

        if (client) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error("Rollback error:", rollbackError);
            }
        }

        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan saat memverifikasi RAB.",
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};