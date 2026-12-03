const gameService = require('../Services/gameService');

exports.handleGetAllGames = async (req, res, next) => {
    try {
        const games = await gameService.getAllGames();
        res.status(200).json(games);
    } catch (error) {
        next(error);
    }
};

exports.getStoreGames = async (req, res, next) => {
    try {
        const search = req.validatedQuery ? req.validatedQuery.search : req.query.search;
        const genre = req.validatedQuery ? req.validatedQuery.genre : req.query.genre;
        const games = genre !== undefined
            ? await gameService.getGamesGroupedByGenre(search, genre)
            : await gameService.getGamesGroupedByGenre(search);
        res.status(200).json(games);
    } catch (error) {
        next(error);
    }
};

exports.getStoreGenres = async (_req, res, next) => {
    try {
        const genres = await gameService.getAvailableGenres();
        res.status(200).json({ genres });
    } catch (error) {
        next(error);
    }
};

exports.getGameById = async (req, res, next) => {
    try {
        const game = await gameService.getGameById(req.params.id);
        res.status(200).json(game);
    } catch (error) {
        next(error);
    }
};
