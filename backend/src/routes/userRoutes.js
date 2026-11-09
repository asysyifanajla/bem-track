
import express from "express";

import {
    getUsers,
    getUserById,
    createUser,
    updateUser,
    updateUserStatus,
} from "../controllers/userController.js";

import { verifyToken } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Semua endpoint hanya bisa diakses Gub/Wagub
router.use(verifyToken, authorizeRoles("gub_wagub"));

// Menampilkan semua user
router.get("/", getUsers);

// Menampilkan detail user
router.get("/:id", getUserById);

// Menambahkan user baru
router.post("/", createUser);

// Mengubah data user
router.put("/:id", updateUser);

// Mengaktifkan atau menonaktifkan user
router.patch("/:id/status", updateUserStatus);

export default router;
