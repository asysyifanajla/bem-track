import db from "../config/database.js";

// GET: Mengambil seluruh transaksi keuangan
export const getTransactions = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT
                ft.id,
                ft.recorded_by,
                u.full_name AS recorded_by_name,
                ft.transaction_type,
                ft.amount,
                ft.description,
                ft.proof_file_url,
                ft.transaction_date,
                ft.created_at
            FROM financial_transactions ft
            JOIN users u ON ft.recorded_by = u.id
            ORDER BY ft.transaction_date DESC`
        );

        return res.status(200).json({
            success: true,
            data: result.rows,
        });
    } catch (error) {
        console.error("Get transactions error:", error);
        return res.status(500).json({
            success: false,
            message: "Gagal mengambil data transaksi",
        });
    }
};

// POST: Menambahkan transaksi keuangan
export const addTransaction = async (req, res) => {
    try {
        const {
            transaction_type,
            amount,
            description,
            proof_file_url,
            transaction_date,
        } = req.body;

        // Validasi input
        if (!transaction_type || !amount || !transaction_date) {
            return res.status(400).json({
                success: false,
                message: "Jenis transaksi, jumlah, dan tanggal wajib diisi",
            });
        }

        if (Number(amount) <= 0 || !Number.isFinite(Number(amount))) {
            return res.status(400).json({
                success: false,
                message: "Jumlah transaksi harus lebih dari 0",
            });
        }

        const result = await db.query(
            `INSERT INTO financial_transactions (
                recorded_by,
                transaction_type,
                amount,
                description,
                proof_file_url,
                transaction_date
            )
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *`,
            [
                req.user.id,
                transaction_type,
                amount,
                description || null,
                proof_file_url || null,
                transaction_date,
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Transaksi berhasil ditambahkan",
            data: result.rows[0],
        });
    } catch (error) {
        console.error("Add transaction error:", error);
        return res.status(500).json({
            success: false,
            message: "Gagal menambahkan transaksi",
        });
    }
};

// PATCH: Memperbarui transaksi keuangan
export const updateTransaction = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            transaction_type,
            amount,
            description,
            proof_file_url,
            transaction_date,
        } = req.body;

        // Cek apakah transaksi tersedia
        const existing = await db.query(
            "SELECT * FROM financial_transactions WHERE id = $1",
            [id]
        );

        if (existing.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Transaksi tidak ditemukan",
            });
        }

        // Gunakan data lama jika field tidak dikirim
        const current = existing.rows[0];

        const newType = transaction_type ?? current.transaction_type;
        const newAmount = amount ?? current.amount;
        const newDescription = description !== undefined
            ? description
            : current.description;
        const newProofFile = proof_file_url !== undefined
            ? proof_file_url
            : current.proof_file_url;
        const newDate = transaction_date ?? current.transaction_date;

        if (
            !Number.isFinite(Number(newAmount)) ||
            Number(newAmount) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Jumlah transaksi harus lebih dari 0",
            });
        }

        const result = await db.query(
            `UPDATE financial_transactions
            SET
                transaction_type = $1,
                amount = $2,
                description = $3,
                proof_file_url = $4,
                transaction_date = $5
            WHERE id = $6
            RETURNING *`,
            [
                newType,
                newAmount,
                newDescription,
                newProofFile,
                newDate,
                id,
            ]
        );

        return res.status(200).json({
            success: true,
            message: "Transaksi berhasil diperbarui",
            data: result.rows[0],
        });
    } catch (error) {
        console.error("Update transaction error:", error);
        return res.status(500).json({
            success: false,
            message: "Gagal memperbarui transaksi",
        });
    }
};

// DELETE: Menghapus transaksi keuangan
export const deleteTransaction = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            `DELETE FROM financial_transactions
            WHERE id = $1
            RETURNING *`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Transaksi tidak ditemukan",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Transaksi berhasil dihapus",
        });
    } catch (error) {
        console.error("Delete transaction error:", error);
        return res.status(500).json({
            success: false,
            message: "Gagal menghapus transaksi",
        });
    }
};
