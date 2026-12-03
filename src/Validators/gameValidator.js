const joi = require('joi');

const storeQuerySchema = joi.object({
    search: joi.string().trim().allow('').max(100),
    genre: joi.string().trim().allow('').max(100)
});

exports.validateStoreQuery = (req, res, next) => {
    const { error, value } = storeQuerySchema.validate(req.query);
    if (error) {
        return res.status(400).json({ error: error.details[0].message });
    }
    req.validatedQuery = value;
    next();
};
