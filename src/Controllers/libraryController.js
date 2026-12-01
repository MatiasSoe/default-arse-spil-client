const path = require('node:path');
const libraryService = require('../Services/libraryService');

exports.getLibraryPage = async (_req, res) => {
    res.status(200).type('html').sendFile(path.join(__dirname, '../Views/library.html'));
};

exports.handleUpdateGameTitle = async (req, res, next) => {
    try {
        const game = await libraryService.updateOwnedGameTitle(
            req.auth.userId,
            req.params.gameId,
            req.validatedBody.title
        );
        res.status(200).json({ game });
    } catch (error) {
        next(error);
    }
};