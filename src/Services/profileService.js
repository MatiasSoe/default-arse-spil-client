const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const sharp = require("sharp");
const userRepository = require("../Repositories/userRepository");
const passwordHasher = require("../utils/passwordHasher");
const AppError = require("../utils/AppError");
const { AVATAR_UPLOAD_DIR } = require("../Middleware/uploadAvatar");

const ALLOWED_IMAGE_FORMATS = new Set(['jpeg', 'png', 'webp']);
const MAX_INPUT_PIXELS = 25_000_000; // Beskytter mod decompression bombs (f.eks. 20000x20000 px)

const toProfile = (user) => ({
    id: user._id,
    username: user.username,
    imageUrl: user.imageUrl,
    description: user.description ?? ''
});

const deleteOldAvatarIfLocal = async (oldImageUrl) => {
    if (!oldImageUrl || !oldImageUrl.startsWith('/uploads/avatars/')) return;

    const fileName = path.basename(oldImageUrl);
    const filePath = path.join(AVATAR_UPLOAD_DIR, fileName);
    try {
        await fs.unlink(filePath);
    } catch (error) {
        if (error.code !== 'ENOENT') {
            console.error('Kunne ikke slette gammelt profilbillede:', error.message);
        }
    }
};

exports.getProfile = async (userId) => {
    const user = await userRepository.getUserById(userId);
    if (!user) {
        throw new AppError('Profilen blev ikke fundet', 404);
    }

    return toProfile(user);
};

exports.UpdateUser = async (description, userId) => {
    const updatedUser = await userRepository.updateUser({ description }, userId);
    if (!updatedUser) {
        throw new AppError('Karakteren blev ikke opdateret');
    }
    return toProfile(updatedUser);
};

exports.UpdateProfile = async (profileData, userId) => {
    const dataToUpdate = { ...profileData };

    if (typeof dataToUpdate.email === 'string') {
        dataToUpdate.email = dataToUpdate.email.trim().toLowerCase();
    }

    if (typeof dataToUpdate.password === 'string' && dataToUpdate.password.length > 0) {
        dataToUpdate.password = await passwordHasher.hashPassword(dataToUpdate.password);
    } else {
        delete dataToUpdate.password;
    }

    const updatedUser = await userRepository.updateUser(dataToUpdate, userId);
    if (!updatedUser) {
        throw new AppError('Profilen blev ikke opdateret', 400);
    }
    return toProfile(updatedUser);
};

exports.updateAvatar = async (userId, file) => {
    if (!file || !file.buffer) {
        throw new AppError('Ingen billedfil blev uploadet', 400);
    }

    const existingUser = await userRepository.getUserById(userId);
    if (!existingUser) {
        throw new AppError('Profilen blev ikke fundet', 404);
    }

    const fileName = `${userId}-${Date.now()}-${crypto.randomUUID()}.webp`;
    const outputPath = path.join(AVATAR_UPLOAD_DIR, fileName);

    try {
        // 1. Tjek filens faktiske indhold/signatur (ikke kun clientens Content-Type header)
        const metadata = await sharp(file.buffer, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
        if (!ALLOWED_IMAGE_FORMATS.has(metadata.format)) {
            throw new AppError('Kun JPEG, PNG og WebP billeder er tilladt', 400);
        }

        // 2. Re-encode til ren WebP: fjerner EXIF/GPS-metadata og evt. skjult payload
        await sharp(file.buffer, { limitInputPixels: MAX_INPUT_PIXELS })
            .rotate()
            .resize(512, 512, { fit: 'cover' })
            .webp({ quality: 80 })
            .toFile(outputPath);
    } catch (error) {
        await fs.unlink(outputPath).catch(() => {});
        if (error instanceof AppError) {
            throw error;
        }
        throw new AppError('Ugyldig eller beskadiget billedfil', 400);
    }

    const newImageUrl = `/uploads/avatars/${fileName}`;
    const updatedUser = await userRepository.updateUser({ imageUrl: newImageUrl }, userId);
    if (!updatedUser) {
        await fs.unlink(outputPath).catch(() => {});
        throw new AppError('Profilbilledet blev ikke opdateret', 400);
    }

    await deleteOldAvatarIfLocal(existingUser.imageUrl);
    return toProfile(updatedUser);
};


exports.getProfileOverview = async (userId) => {
    const user = await userRepository.getUserById(userId);
    if (!user) {
        throw new AppError('Profilen blev ikke fundet', 404);
    }

    return {
        username: user.username,
        imageUrl: user.imageUrl,
        credits: user.credits ?? 0
    };
};
