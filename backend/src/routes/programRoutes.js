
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
import {
    getCommitteeMembers,
    addCommitteeMember,
    updateCommitteeMember,
    deleteCommitteeMember,
} from "../controllers/committeeController.js";
import {
    getProgramTags,
    addProgramTag,
    updateProgramTag,
    deleteProgramTag,
} from "../controllers/tagController.js";
import {
    getProgramTimelines,
    addProgramTimeline,
    updateProgramTimeline,
    deleteProgramTimeline,
} from "../controllers/timelineController.js";
import { getApprovalLogs } from "../controllers/approvalController.js";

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

// Pengelolaan anggota panitia
router.get(
    "/:programId/committees",
    verifyToken,
    getCommitteeMembers
);

router.post(
    "/:programId/committees",
    verifyToken,
    addCommitteeMember
);

router.patch(
    "/:programId/committees/:memberId",
    verifyToken,
    updateCommitteeMember
);

router.delete(
    "/:programId/committees/:memberId",
    verifyToken,
    deleteCommitteeMember
);

// Pengelolaan tag proker
router.get(
    "/:programId/tags",
    verifyToken,
    getProgramTags
);

router.post(
    "/:programId/tags",
    verifyToken,
    addProgramTag
);

router.patch(
    "/:programId/tags/:tagId",
    verifyToken,
    updateProgramTag
);

router.delete(
    "/:programId/tags/:tagId",
    verifyToken,
    deleteProgramTag
);

// Pengelolaan timeline proker
router.get(
    "/:programId/timelines",
    verifyToken,
    getProgramTimelines
);

router.post(
    "/:programId/timelines",
    verifyToken,
    addProgramTimeline
);

router.patch(
    "/:programId/timelines/:timelineId",
    verifyToken,
    updateProgramTimeline
);

router.delete(
    "/:programId/timelines/:timelineId",
    verifyToken,
    deleteProgramTimeline
);

router.get("/:programId/approval-logs", verifyToken, getApprovalLogs);

export default router;
