
import express from "express";

import {
    getPrograms,
    getProgramById,
    createProgram,
    verifyRab,
    uploadProgramProposal,
    replaceRab,
    verifyProposal,
    verifyFinalProgram,
} from "../controllers/programController.js";

import { verifyToken } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

import {
    uploadRab,
    uploadProposal,
} from "../middleware/uploadMiddleware.js";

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

// Mengganti RAB setelah diminta revisi Bendum
router.patch(
    "/:id/rab",
    verifyToken,
    authorizeRoles("departemen", "sekum"),
    uploadRab,
    replaceRab
);

// Upload proposal setelah RAB disetujui
router.patch(
    "/:id/proposal",
    verifyToken,
    authorizeRoles("departemen", "sekum"),
    uploadProposal,
    uploadProgramProposal
);

// Melihat detail proker
router.get("/:id", verifyToken, getProgramById);

// Membuat proker dan mengunggah RAB
router.post(
    "/",
    verifyToken,
    authorizeRoles("departemen", "sekum", "gub_wagub"),
    uploadRab,
    createProgram
);

// Verifikasi proposal oleh Sekum
router.patch(
    "/:id/verify-proposal",
    verifyToken,
    authorizeRoles("sekum"),
    verifyProposal
);

// Verifikasi akhir oleh Gub/Wagub
router.patch(
    "/:id/verify-final",
    verifyToken,
    authorizeRoles("gub_wagub"),
    verifyFinalProgram
);
export default router;
