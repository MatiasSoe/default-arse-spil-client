const gameRepository = require('../Repositories/gameRepository');
const AppError = require('../utils/AppError');
const { normalizeGenreList } = require('../utils/genreUtils');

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

const getGamesGroupedByGenre = async (search = '', genre = '') => {
    const normalizedSearch = typeof search === 'string' ? search.trim() : '';
    const normalizedGenre = typeof genre === 'string' ? genre.trim() : '';

    let games;
    if (normalizedSearch && normalizedGenre) {
        games = await gameRepository.findByTitleSearchAndGenre(normalizedSearch, normalizedGenre);
    } else if (normalizedSearch) {
        games = await gameRepository.findByTitleSearch(normalizedSearch);
    } else if (normalizedGenre) {
        games = await gameRepository.findByGenre(normalizedGenre);
    } else {
        games = await gameRepository.findAll();
    }

    return games.reduce((grouped, game) => {
        const genreKey = typeof game.genre === 'string' && game.genre.trim()
            ? game.genre.trim()
            : 'Andet';
        if (!grouped[genreKey]) {
            grouped[genreKey] = [];
        }
        grouped[genreKey].push(toPublicGame(game));
        return grouped;
    }, {});
};

const getAvailableGenres = async () => {
    const rawGenres = await gameRepository.findDistinctGenres();
    return normalizeGenreList(rawGenres);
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
    getAvailableGenres,
    getGameById
};
