
import express from "express";
import cors from "cors";
import "dotenv/config";
import db from "./config/database.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import departmentRoutes from "./routes/departmentRoutes.js";
import programRoutes from "./routes/programRoutes.js";
import financeRoutes from "./routes/financeRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/programs", programRoutes);
app.use("/api/transactions", financeRoutes);
app.use("/api/notifications", notificationRoutes);

// Endpoint utama
app.get("/", (req, res) => {
    res.json({
        message: "Welcome to BEM-Track Backend API",
        status: "Server is running",
    });
});

// Mengecek server
app.get("/api/health", (req, res) => {
    res.json({
        status: "OK",
        message: "BEM-Track API is healthy",
    });
});

// Mengecek koneksi PostgreSQL
app.get("/api/db-test", async (req, res) => {
    try {
        const result = await db.query("SELECT NOW()");

        res.json({
            status: "Connected",
            message: "PostgreSQL connection successful",
            time: result.rows[0].now,
        });
    } catch (error) {
        console.error("Database error:", error.message);

        res.status(500).json({
            status: "Error",
            message: "Database connection failed",
        });
    }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`BEM-Track Backend running on http://localhost:${PORT}`);
});
