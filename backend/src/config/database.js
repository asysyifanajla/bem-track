
import pg from "pg";
import "dotenv/config";

const { Pool } = pg;

const db = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

// Mengecek koneksi database
db.on("connect", () => {
    console.log("PostgreSQL connected!");
});

db.on("error", (err) => {
    console.error("Unexpected database error:", err);
});

export default db;
