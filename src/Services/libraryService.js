const userRepository = require('../Repositories/userRepository');
const userGameRepository = require('../Repositories/userGameRepository');
const AppError = require('../utils/AppError');
const { normalizeGenreList } = require('../utils/genreUtils');

const toOwnedGame = (userGame) => ({
    id: userGame.game_id._id.toString(),
    title: userGame.customTitle || userGame.game_id.title,
    originalTitle: userGame.game_id.title,
    customTitle: userGame.customTitle ?? null,
    thumbnail: userGame.game_id.thumbnail,
    genre: userGame.game_id.genre,
    platform: userGame.game_id.platform,
    purchasedAt: userGame.purchasedAt,
    playTimeMinutes: userGame.playTimeMinutes ?? 0,
    lastPlayedAt: userGame.lastPlayedAt ?? null,
    isFavorite: userGame.isFavorite ?? false
});

const toOwnedGameDetails = (userGame) => ({
    id: userGame.game_id._id.toString(),
    title: userGame.customTitle || userGame.game_id.title,
    originalTitle: userGame.game_id.title,
    customTitle: userGame.customTitle ?? null,
    thumbnail: userGame.game_id.thumbnail,
    short_description: userGame.game_id.short_description ?? '',
    genre: userGame.game_id.genre,
    platform: userGame.game_id.platform ?? '',
    publisher: userGame.game_id.publisher ?? '',
    developer: userGame.game_id.developer ?? '',
    release_date: userGame.game_id.release_date ?? '',
    price: userGame.game_id.price,
    purchasedAt: userGame.purchasedAt,
    playTimeMinutes: userGame.playTimeMinutes ?? 0,
    lastPlayedAt: userGame.lastPlayedAt ?? null,
    isFavorite: userGame.isFavorite ?? false
});

exports.getOwnedGames = async (userId, search, genre) => {
    const user = await userRepository.getUserById(userId);
    if (!user) {
        throw new AppError('Brugeren blev ikke fundet', 404);
    }

    const normalizedSearch = typeof search === 'string' ? search.trim() : '';
    const normalizedGenre = typeof genre === 'string' ? genre.trim() : '';
    const userGames = await userGameRepository.findOwnedGamesByUserId(
        userId,
        normalizedSearch,
        normalizedGenre
    );

    // Filtrér evt. slettede eller ikke-matchende spil fra (hvor populate giver null)
    return userGames
        .filter((entry) => entry.game_id)
        .map(toOwnedGame);
};

exports.getOwnedGameGenres = async (userId) => {
    const user = await userRepository.getUserById(userId);
    if (!user) {
        throw new AppError('Brugeren blev ikke fundet', 404);
    }

    const rawGenres = await userGameRepository.findOwnedGenresByUserId(userId);
    return normalizeGenreList(rawGenres);
};

exports.getOwnedGameDetails = async (userId, gameId) => {
    const user = await userRepository.getUserById(userId);
    if (!user) {
        throw new AppError('Brugeren blev ikke fundet', 404);
    }

    const userGame = await userGameRepository.findOwnedGameByUserAndGameId(userId, gameId);
    if (!userGame || !userGame.game_id) {
        throw new AppError('Spillet blev ikke fundet i dit bibliotek', 404);
    }

    return toOwnedGameDetails(userGame);
};

exports.playOwnedGame = async (userId, gameId, addedMinutes = 0) => {
    const user = await userRepository.getUserById(userId);
    if (!user) {
        throw new AppError('Brugeren blev ikke fundet', 404);
    }

    const normalizedMinutes = typeof addedMinutes === 'number' && Number.isFinite(addedMinutes) && addedMinutes > 0
        ? Math.floor(addedMinutes)
        : 0;

    const updatedUserGame = await userGameRepository.recordGamePlay(
        userId,
        gameId,
        new Date(),
        normalizedMinutes
    );

    if (!updatedUserGame || !updatedUserGame.game_id) {
        throw new AppError('Spillet blev ikke fundet i dit bibliotek', 404);
    }

    return toOwnedGameDetails(updatedUserGame);
};

exports.updateOwnedGameTitle = async (userId, gameId, newTitle) => {
    const trimmedTitle = typeof newTitle === 'string' ? newTitle.trim() : '';
    if (!trimmedTitle) {
        throw new AppError('Den nye titel må ikke være tom', 400);
    }

    const updatedUserGame = await userGameRepository.updateCustomTitle(userId, gameId, trimmedTitle);
    if (!updatedUserGame || !updatedUserGame.game_id) {
        throw new AppError('Spillet blev ikke fundet for denne bruger', 404);
    }

    return toOwnedGameDetails(updatedUserGame);
};

const updateOwnedGameFavoriteStatus = async (userId, gameId, isFavorite) => {
    const updatedUserGame = await userGameRepository.updateFavoriteStatus(userId, gameId, isFavorite);
    if (updatedUserGame) {
        return updatedUserGame.isFavorite;
    }

    const userGame = await userGameRepository.findByUserAndGame(userId, gameId);
    if (!userGame) {
        throw new AppError('Spillet blev ikke fundet i dit bibliotek', 404);
    }

    const message = isFavorite
        ? 'Spillet er allerede favorit i dit bibliotek'
        : 'Spillet er ikke favorit i dit bibliotek';
    throw new AppError(message, 400);
};

exports.addOwnedGameFavorite = async (userId, gameId) => {
    return updateOwnedGameFavoriteStatus(userId, gameId, true);
};

exports.removeOwnedGameFavorite = async (userId, gameId) => {
    return updateOwnedGameFavoriteStatus(userId, gameId, false);
};
