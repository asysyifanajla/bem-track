
import express from "express";
import { getDepartments } from "../controllers/departmentController.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// Semua user yang sudah login boleh melihat departemen
router.get("/", verifyToken, getDepartments);

export default router;
