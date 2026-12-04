const bcrypt = require('bcrypt')
const { getPasswordByteLength, MAX_PASSWORD_BYTES } = require('./passwordPolicy');

const SALT_ROUNDS = 12; // Antal runder for saltning af password

const assertPasswordValidForBcrypt = (password) => {
    if (typeof password !== 'string') {
        throw new TypeError('Adgangskoden skal være en string');
    }
    if (getPasswordByteLength(password) > MAX_PASSWORD_BYTES) {
        throw new RangeError(`Adgangskoden må højst være ${MAX_PASSWORD_BYTES} bytes`);
    }
};

exports.hashPassword = async (plainPassword) => {
    assertPasswordValidForBcrypt(plainPassword);
    return await bcrypt.hash(plainPassword, SALT_ROUNDS)
}

exports.comparePassword = async (plainPassword, hashedPassword) => {
    assertPasswordValidForBcrypt(plainPassword);
    return await bcrypt.compare(plainPassword, hashedPassword)
}





