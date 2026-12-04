const MAX_PASSWORD_BYTES = 72;
const MIN_PASSWORD_CHARACTERS = 8;

const getPasswordByteLength = (password) => Buffer.byteLength(password, 'utf8');

const validatePassword = (password, helpers, { requireMinimum = false } = {}) => {
    if (typeof password !== 'string') {
        return helpers.error('string.base');
    }

    if (requireMinimum && Array.from(password).length < MIN_PASSWORD_CHARACTERS) {
        return helpers.message({ custom: `Adgangskoden skal være mindst ${MIN_PASSWORD_CHARACTERS} tegn` });
    }

    if (getPasswordByteLength(password) > MAX_PASSWORD_BYTES) {
        return helpers.message({ custom: `Adgangskoden må højst være ${MAX_PASSWORD_BYTES} bytes` });
    }

    return password;
};

module.exports = {
    MAX_PASSWORD_BYTES,
    MIN_PASSWORD_CHARACTERS,
    getPasswordByteLength,
    validatePassword
};
