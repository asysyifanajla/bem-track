
import bcrypt from "bcrypt";
import db from "../config/database.js";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const rl = readline.createInterface({ input, output });

const allowedRoles = ["gub_wagub", "sekum", "bendum", "departemen"];

async function createUser() {
    try {
        console.log("\n=== BEM-TRACK USER REGISTRATION ===\n");

        const fullName = (await rl.question("Nama lengkap: ")).trim();
        const email = (await rl.question("Email: ")).trim().toLowerCase();
        const password = await rl.question("Password: ");

        console.log("\nPilih role:");
        console.log("1. gub_wagub");
        console.log("2. sekum");
        console.log("3. bendum");
        console.log("4. departemen");

        const roleChoice = await rl.question("\nMasukkan pilihan (1-4): ");

        const roleMap = {
            "1": "gub_wagub",
            "2": "sekum",
            "3": "bendum",
            "4": "departemen",
        };

        const role = roleMap[roleChoice];

        if (!fullName || !email || !password || !role) {
            throw new Error("Semua data wajib diisi dengan benar.");
        }

        if (password.length < 8) {
            throw new Error("Password minimal 8 karakter.");
        }

        let departmentId = null;

        if (role === "departemen") {
            const departments = await db.query(
                "SELECT id, name, code FROM departments ORDER BY name"
            );

            if (departments.rows.length === 0) {
                throw new Error("Belum ada data departemen di database.");
            }

            console.log("\nDaftar departemen:");

            departments.rows.forEach((department) => {
                console.log(`${department.code} - ${department.name}`);
            });

            const departmentCode = (
                await rl.question("\nMasukkan kode departemen: ")
            ).trim();

            const selectedDepartment = departments.rows.find(
                (department) =>
                    department.code.toLowerCase() === departmentCode.toLowerCase()
            );

            if (!selectedDepartment) {
                throw new Error("Kode departemen tidak ditemukan.");
            }

            departmentId = selectedDepartment.id;
        }

        const existingUser = await db.query(
            "SELECT id FROM users WHERE email = $1",
            [email]
        );

        if (existingUser.rows.length > 0) {
            throw new Error("Email sudah terdaftar.");
        }

        const passwordHash = await bcrypt.hash(password, 10);

        await db.query(
            `INSERT INTO users
       (full_name, email, password_hash, role, department_id)
       VALUES ($1, $2, $3, $4, $5)`,
            [fullName, email, passwordHash, role, departmentId]
        );

        console.log("\nAkun berhasil dibuat!");
        console.log(`Nama  : ${fullName}`);
        console.log(`Email : ${email}`);
        console.log(`Role  : ${role}`);

    } catch (error) {
        console.error("\nGagal membuat akun:", error.message);
    } finally {
        rl.close();
        await db.end();
    }
}

createUser();
