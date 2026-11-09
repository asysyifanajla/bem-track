
import express from "express";
import { login, getProfile } from "../controllers/authController.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Login
router.post("/login", login);

// Get Profile
router.get("/profile", verifyToken, getProfile);

// Testing Role Sekum
router.get(
    "/sekum-test",
    verifyToken,
    authorizeRoles("sekum"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "Akses Sekum berhasil!",
            user: req.user,
        });
    }
);

export default router;
