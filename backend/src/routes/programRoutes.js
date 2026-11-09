import express from "express";

import {
    getPrograms,
    getProgramById,
    createProgram,
    verifyRab,
} from "../controllers/programController.js";

import { verifyToken } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { uploadRab } from "../middleware/uploadMiddleware.js";

const router = express.Router();

// Melihat daftar seluruh proker
router.get("/", verifyToken, getPrograms);

// Verifikasi RAB oleh Bendum
router.patch(
    "/:id/verify-rab",
    verifyToken,
    authorizeRoles("bendum"),
    verifyRab
);

// Melihat detail proker
router.get("/:id", verifyToken, getProgramById);

// Membuat proker dan mengunggah RAB
router.post(
    "/",
    verifyToken,
    authorizeRoles("departemen", "sekum"),
    uploadRab,
    createProgram
);

export default router;