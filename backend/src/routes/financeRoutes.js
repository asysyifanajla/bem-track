import express from "express";

import {
    getTransactions,
    addTransaction,
    updateTransaction,
    deleteTransaction,
} from "../controllers/financeController.js";

import { verifyToken } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.get("/", verifyToken, authorizeRoles("bendum"), getTransactions);
router.post("/", verifyToken, authorizeRoles("bendum"), addTransaction);
router.patch("/:id", verifyToken, authorizeRoles("bendum"), updateTransaction);
router.delete("/:id", verifyToken, authorizeRoles("bendum"), deleteTransaction);

export default router;