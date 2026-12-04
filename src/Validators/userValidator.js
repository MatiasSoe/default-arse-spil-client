const joi = require('joi');
const { validatePassword } = require('../utils/passwordPolicy');

const userValidationSchema = joi.object({
    username: joi.string().required(),
    email: joi.string().email().required(),
    password: joi.string().required().custom((password, helpers) =>
        validatePassword(password, helpers, { requireMinimum: true })
    ),
})

exports.validateUser = (req, res, next) => {
    const {error} = userValidationSchema.validate(req.body);

    if (error) {
        return res.status(400).json({error: error.details[0].message});
    }
    next();
}
