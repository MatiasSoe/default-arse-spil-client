const path = require('node:path');
const libraryService = require('../Services/libraryService');

exports.getLibraryPage = async (_req, res) => {
    res.status(200).type('html').sendFile(path.join(__dirname, '../Views/library.html'));
};

exports.getLibraryGamePage = async (_req, res) => {
    res.status(200).type('html').sendFile(path.join(__dirname, '../Views/libraryGameInfo.html'));
};

exports.handleGetOwnedGameDetails = async (req, res, next) => {
    try {
        const game = await libraryService.getOwnedGameDetails(
            req.auth.userId,
            req.params.gameId
        );
        res.status(200).json({ game });
    } catch (error) {
        next(error);
    }
};

exports.handlePlayGame = async (req, res, next) => {
    try {
        const minutes = req.validatedBody ? req.validatedBody.minutes : 0;
        const game = await libraryService.playOwnedGame(
            req.auth.userId,
            req.params.gameId,
            minutes
        );
        res.status(200).json({ game });
    } catch (error) {
        next(error);
    }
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
