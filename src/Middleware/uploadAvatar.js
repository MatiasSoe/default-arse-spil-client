const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('../utils/AppError');

const AVATAR_UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'avatars');
const ALLOWED_MIME_TYPES = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
};

fs.mkdirSync(AVATAR_UPLOAD_DIR, { recursive: true });

//destination bliver brugt internally af Multer.diskStorage
const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, AVATAR_UPLOAD_DIR);
    },
    filename: (req, file, cb) => {
        const ext = ALLOWED_MIME_TYPES[file.mimetype];
        const uniqueName = `${req.auth.userId}-${Date.now()}-${crypto.randomUUID()}${ext}`;
        cb(null, uniqueName);
    },
});

const fileFilter = (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES[file.mimetype]) {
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
