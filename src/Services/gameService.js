const gameRepository = require('../Repositories/gameRepository');
const AppError = require('../utils/AppError');

const toPublicGame = (game) => ({
    id: game._id.toString(),
    title: game.title,
    thumbnail: game.thumbnail,
    short_description: game.short_description,
    genre: game.genre,
    platform: game.platform,
    publisher: game.publisher,
    developer: game.developer,
    release_date: game.release_date,
    price: game.price
});

const getAllGames = async () => {
    const games = await gameRepository.findAll();
    return games.map(toPublicGame);
};

const getGamesGroupedByGenre = async (search = '') => {
    const normalizedSearch = typeof search === 'string' ? search.trim() : '';
    const games = normalizedSearch
        ? await gameRepository.findByTitleSearch(normalizedSearch)
        : await gameRepository.findAll();

    return games.reduce((grouped, game) => {
        const genre = game.genre || 'Andet';
        if (!grouped[genre]) {
            grouped[genre] = [];
        }
        grouped[genre].push(toPublicGame(game));
        return grouped;
    }, {});
};

const getGameById = async (id) => {
    if (!/^[a-f\d]{24}$/i.test(id)) {
        throw new AppError('Ugyldigt spil-id', 400);
    }

    const game = await gameRepository.findById(id);
    if (!game) {
        throw new AppError('Spillet blev ikke fundet', 404);
    }
    return toPublicGame(game);
};

module.exports = {
    getAllGames,
    getGamesGroupedByGenre,
    getGameById
};
