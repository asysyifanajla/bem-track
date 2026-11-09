
import bcrypt from "bcrypt";
import db from "../config/database.js";

const allowedRoles = [
    "gub_wagub",
    "sekum",
    "bendum",
    "departemen",
];

// GET ALL USERS
export const getUsers = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT
                u.id,
                u.full_name,
                u.email,
                u.role,
                u.department_id,
                d.name AS department_name,
                u.is_active,
                u.created_at
             FROM users u
             LEFT JOIN departments d
                ON u.department_id = d.id
             ORDER BY u.created_at DESC`
        );

        return res.status(200).json({
            success: true,
            message: "Berhasil mengambil data pengguna",
            total: result.rows.length,
            users: result.rows,
        });

    } catch (error) {
        console.error("Get users error:", error);

        return res.status(500).json({
            success: false,
            message: "Gagal mengambil data pengguna",
        });
    }
};


// GET USER BY ID
export const getUserById = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            `SELECT
                u.id,
                u.full_name,
                u.email,
                u.role,
                u.department_id,
                d.name AS department_name,
                u.is_active,
                u.created_at
             FROM users u
             LEFT JOIN departments d
                ON u.department_id = d.id
             WHERE u.id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Pengguna tidak ditemukan",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Berhasil mengambil detail pengguna",
            user: result.rows[0],
        });

    } catch (error) {
        console.error("Get user detail error:", error);

        return res.status(500).json({
            success: false,
            message: "Gagal mengambil detail pengguna",
        });
    }
};


// CREATE USER
export const createUser = async (req, res) => {
    try {
        const {
            full_name,
            email,
            password,
            role,
            department_id,
        } = req.body;

        if (!full_name?.trim() || !email?.trim() || !password || !role) {
            return res.status(400).json({
                success: false,
                message: "Nama, email, password, dan role wajib diisi",
            });
        }

        if (!allowedRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Role tidak valid",
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password minimal 8 karakter",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Periksa email duplikat
        const existingUser = await db.query(
            "SELECT id FROM users WHERE email = $1",
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email sudah terdaftar",
            });
        }

        let selectedDepartmentId = null;

        // Role departemen wajib memiliki department_id
        if (role === "departemen") {
            if (!department_id) {
                return res.status(400).json({
                    success: false,
                    message: "Departemen wajib dipilih",
                });
            }

            const department = await db.query(
                "SELECT id FROM departments WHERE id = $1",
                [department_id]
            );

            if (department.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Departemen tidak ditemukan",
                });
            }

            selectedDepartmentId = department_id;
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        const result = await db.query(
            `INSERT INTO users
                (full_name, email, password_hash, role, department_id)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING
                id, full_name, email, role, department_id,
                is_active, created_at`,
            [
                full_name.trim(),
                normalizedEmail,
                passwordHash,
                role,
                selectedDepartmentId,
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Pengguna berhasil ditambahkan",
            user: result.rows[0],
        });

    } catch (error) {
        console.error("Create user error:", error);

        return res.status(500).json({
            success: false,
            message: "Gagal menambahkan pengguna",
        });
    }
};


// UPDATE USER
export const updateUser = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            full_name,
            email,
            password,
            role,
            department_id,
        } = req.body;

        const currentUser = await db.query(
            "SELECT * FROM users WHERE id = $1",
            [id]
        );

        if (currentUser.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Pengguna tidak ditemukan",
            });
        }

        const oldUser = currentUser.rows[0];

        const newName = full_name !== undefined
            ? full_name.trim()
            : oldUser.full_name;

        const newEmail = email !== undefined
            ? email.trim().toLowerCase()
            : oldUser.email;

        const newRole = role !== undefined
            ? role
            : oldUser.role;

        if (!newName || !newEmail) {
            return res.status(400).json({
                success: false,
                message: "Nama dan email tidak boleh kosong",
            });
        }

        if (!allowedRoles.includes(newRole)) {
            return res.status(400).json({
                success: false,
                message: "Role tidak valid",
            });
        }

        // Periksa email duplikat
        const duplicateEmail = await db.query(
            `SELECT id FROM users
             WHERE email = $1 AND id != $2`,
            [newEmail, id]
        );

        if (duplicateEmail.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email sudah digunakan pengguna lain",
            });
        }

        let newDepartmentId = null;

        if (newRole === "departemen") {
            newDepartmentId = department_id !== undefined
                ? department_id
                : oldUser.department_id;

            if (!newDepartmentId) {
                return res.status(400).json({
                    success: false,
                    message: "Departemen wajib dipilih",
                });
            }

            const department = await db.query(
                "SELECT id FROM departments WHERE id = $1",
                [newDepartmentId]
            );

            if (department.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Departemen tidak ditemukan",
                });
            }
        }

        let passwordHash = oldUser.password_hash;

        if (password !== undefined && password !== "") {
            if (password.length < 8) {
                return res.status(400).json({
                    success: false,
                    message: "Password minimal 8 karakter",
                });
            }

            passwordHash = await bcrypt.hash(password, 10);
        }

        const result = await db.query(
            `UPDATE users
             SET
                full_name = $1,
                email = $2,
                password_hash = $3,
                role = $4,
                department_id = $5
             WHERE id = $6
             RETURNING
                id, full_name, email, role, department_id,
                is_active, created_at`,
            [
                newName,
                newEmail,
                passwordHash,
                newRole,
                newDepartmentId,
                id,
            ]
        );

        return res.status(200).json({
            success: true,
            message: "Data pengguna berhasil diperbarui",
            user: result.rows[0],
        });

    } catch (error) {
        console.error("Update user error:", error);

        return res.status(500).json({
            success: false,
            message: "Gagal memperbarui data pengguna",
        });
    }
};


// UPDATE USER STATUS
export const updateUserStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { is_active } = req.body;

        if (typeof is_active !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "Status akun harus berupa boolean",
            });
        }

        const result = await db.query(
            `UPDATE users
             SET is_active = $1
             WHERE id = $2
             RETURNING id, full_name, email, role, is_active`,
            [is_active, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Pengguna tidak ditemukan",
            });
        }

        return res.status(200).json({
            success: true,
            message: is_active
                ? "Akun berhasil diaktifkan"
                : "Akun berhasil dinonaktifkan",
            user: result.rows[0],
        });

    } catch (error) {
        console.error("Update user status error:", error);

        return res.status(500).json({
            success: false,
            message: "Gagal mengubah status pengguna",
        });
    }
};
