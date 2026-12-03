const libraryService = require('../Services/libraryService');
const renderView = require('../utils/renderView');

exports.getLibraryPage = async (_req, res) => {
    await renderView(res, 'library.html', 'library');
};

exports.getLibraryGamePage = async (_req, res) => {
    await renderView(res, 'libraryGameInfo.html', 'library');
};

exports.handleGetOwnedGameGenres = async (req, res, next) => {
    try {
        const genres = await libraryService.getOwnedGameGenres(req.auth.userId);
        res.status(200).json({ genres });
    } catch (error) {
        next(error);
    }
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

const updateFavorite = async (req, res, next, isFavorite) => {
    try {
        const updateFavoriteStatus = isFavorite
            ? libraryService.addOwnedGameFavorite
            : libraryService.removeOwnedGameFavorite;
        const favorite = await updateFavoriteStatus(req.auth.userId, req.params.gameId);
        res.status(200).json({ isFavorite: favorite });
    } catch (error) {
        next(error);
    }
};

exports.handleAddGameFavorite = (req, res, next) => updateFavorite(req, res, next, true);

exports.handleRemoveGameFavorite = (req, res, next) => updateFavorite(req, res, next, false);
