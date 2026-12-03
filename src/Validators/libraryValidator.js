const joi = require('joi');

const libraryQuerySchema = joi.object({
    search: joi.string().trim().allow('').max(100),
    genre: joi.string().trim().allow('').max(100)
});

const buyGameSchema = joi.object({
    gameId: joi.string().trim().hex().length(24).required()
});

const gameIdParamSchema = joi.object({
    gameId: joi.string().trim().hex().length(24).required()
});

const updateGameTitleSchema = joi.object({
    title: joi.string().trim().min(1).max(100).required()
});

const playGameSchema = joi.object({
    minutes: joi.number().integer().min(0).max(1440).default(0)
});

exports.validateLibraryQuery = (req, res, next) => {
    const { error, value } = libraryQuerySchema.validate(req.query);
    if (error) {
        return res.status(400).json({ error: error.details[0].message });
    }
    req.validatedQuery = value;
    next();
};

exports.validateGameTitleUpdate = (req, res, next) => {
    const { error, value } = updateGameTitleSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ error: error.details[0].message });
    }
    req.validatedBody = value;
    next();
};

exports.validatePlayGame = (req, res, next) => {
    const { error, value } = playGameSchema.validate(req.body || {});
    if (error) {
        return res.status(400).json({ error: error.details[0].message });
    }
    req.validatedBody = value;
    next();
};

exports.validateBuyGame = (req, res, next) => {
    const { error, value } = buyGameSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ error: error.details[0].message });
    }
    req.body = value;
    next();
};

exports.validateGameIdParam = (req, res, next) => {
    const { error, value } = gameIdParamSchema.validate(req.params);
    if (error) {
        return res.status(400).json({ error: error.details[0].message });
    }
    req.params = value;
    next();
};
