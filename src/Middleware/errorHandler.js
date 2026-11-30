const multer = require("multer");
const AppError = require("../utils/AppError");

function errorHandler(err, _req, res, _next){
    if (err instanceof AppError){
        return res.status(err.status).json({error: err.message})
    }
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'Filen er for stor (maks 2 MB)' });
        }
        return res.status(400).json({ error: 'Ugyldig filupload' });
    }
    // Handle specific Mongoose errors
    // Duplicate key error (e.g., unique constraint violation)
    if (err.code === 11000) {
        const message = err.keyPattern && err.keyPattern.email
            ? 'Email er allerede i brug'
            : 'Data findes allerede';
        return res.status(409).json({ error: message });
    }
    if (err.name === 'ValidationError' || err.name === 'CastError') {
        return res.status(400).json({error: 'Ugyldige data'});
    }
    if (err.type === 'entity.parse.failed'){
        return res.status(400).json({error: 'Ugyldigt JSON'});
    }
    console.error('Uventet serverfejl:', err);
    res.status(500).json({error: 'Intern serverfejl'});
}
module.exports = errorHandler

