const joi = require('joi');

const addCreditsSchema = joi.object({
    amount: joi.number().integer().positive().max(100000).required()
});

exports.validateAddCredits = (req, res, next) => {
    const { error, value } = addCreditsSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ error: error.details[0].message });
    }
    req.body = value;
    next();
};
