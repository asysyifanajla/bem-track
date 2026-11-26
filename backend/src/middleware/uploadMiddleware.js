import multer from "multer";
import path from "path";

// Format file yang diperbolehkan
const allowedExtensions = [".pdf", ".doc", ".docx"];

const allowedMimeTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

// Konfigurasi Multer
const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 20 * 1024 * 1024,
        files: 1,
    },

    fileFilter: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();

        const isAllowedExtension = allowedExtensions.includes(extension);
        const isAllowedMimeType = allowedMimeTypes.includes(file.mimetype);

        if (isAllowedExtension && isAllowedMimeType) {
            return callback(null, true);
        }

        return callback(
            new Error("Format file harus PDF, DOC, atau DOCX.")
        );
    },
});

// Middleware upload RAB
export const uploadRab = (req, res, next) => {
    upload.single("rab")(req, res, (error) => {
        if (error instanceof multer.MulterError) {
            if (error.code === "LIMIT_FILE_SIZE") {
                return res.status(413).json({
                    success: false,
                    message: "Ukuran file maksimal 20 MB.",
                });
            }

            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        if (error) {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        next();
    });
};

// Middleware upload proposal
export const uploadProposal = (req, res, next) => {
    upload.single("proposal")(req, res, (error) => {
        if (error instanceof multer.MulterError) {
            if (error.code === "LIMIT_FILE_SIZE") {
                return res.status(413).json({
                    success: false,
                    message: "Ukuran file maksimal 20 MB.",
                });
            }

            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        if (error) {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        next();
    });
};