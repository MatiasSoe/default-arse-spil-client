const fs = require('fs');
const path = require('path');
const multer = require('multer');
const AppError = require('../utils/AppError');

const AVATAR_UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'avatars');
const ALLOWED_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
]);

fs.mkdirSync(AVATAR_UPLOAD_DIR, { recursive: true });

// Gemmer midlertidigt i RAM (ikke på disk), så billedet først valideres og re-encodes af sharp
const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
        return cb(new AppError('Kun JPEG, PNG og WebP billeder er tilladt', 400), false);
    }
    cb(null, true);
};

const uploadAvatar = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 2 * 1024 * 1024, // 2 MB
        files: 1,
    },
});

module.exports = { uploadAvatar, AVATAR_UPLOAD_DIR };
