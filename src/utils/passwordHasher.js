const bcrypt = require('bcrypt');
const AppError = require('./AppError');

const SALT_ROUNDS = 12; // Antal runder for saltning af password
const MAX_PASSWORD_BYTES = 72;

const exceedsMaxPasswordBytes = (plainPassword) =>
    typeof plainPassword === 'string' && Buffer.byteLength(plainPassword, 'utf8') > MAX_PASSWORD_BYTES;

exports.MAX_PASSWORD_BYTES = MAX_PASSWORD_BYTES;

exports.hashPassword = async (plainPassword) => {
    if (exceedsMaxPasswordBytes(plainPassword)) {
        throw new AppError(`Adgangskoden må højst fylde ${MAX_PASSWORD_BYTES} bytes`, 400);
    }
    return await bcrypt.hash(plainPassword, SALT_ROUNDS);
};

exports.comparePassword = async (plainPassword, hashedPassword) => {
    if (exceedsMaxPasswordBytes(plainPassword)) {
        return false;
    }
    return await bcrypt.compare(plainPassword, hashedPassword);
};
