const joi = require('joi');
const { MAX_PASSWORD_BYTES } = require('../utils/passwordHasher');

const registerSchema = joi.object({
    username: joi.string().trim().min(3).max(30).required(),
    email: joi.string().trim().email().required(),
    password: joi.string()
        .min(8)
        .max(MAX_PASSWORD_BYTES, 'utf8')
        .required()
        .messages({
            'string.max': `Adgangskoden må højst fylde ${MAX_PASSWORD_BYTES} bytes`
        })
});

const loginSchema = joi.object({
    email: joi.string().trim().email().required(),
    password: joi.string().required()
});

exports.validateRegister = (req, res, next) => {
    const { error, value } = registerSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ error: error.details[0].message });
    }
    req.body = value;
    next();
};

exports.validateLogin = (req, res, next) => {
    const { error, value } = loginSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ error: error.details[0].message });
    }
    req.body = value;
    next();
};
