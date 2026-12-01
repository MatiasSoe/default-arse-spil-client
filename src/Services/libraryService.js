const userRepository = require('../Repositories/userRepository');
const userGameRepository = require('../Repositories/userGameRepository');
const AppError = require('../utils/AppError');

const toOwnedGame = (userGame) => ({
    id: userGame.game_id._id.toString(),
    title: userGame.customTitle || userGame.game_id.title,
    thumbnail: userGame.game_id.thumbnail,
    genre: userGame.game_id.genre,
    platform: userGame.game_id.platform,
    purchasedAt: userGame.purchasedAt
});

exports.getOwnedGames = async (userId, search) => {
    const user = await userRepository.getUserById(userId);
    if (!user) {
        throw new AppError('Brugeren blev ikke fundet', 404);
    }

    const normalizedSearch = typeof search === 'string' ? search.trim() : '';
    const userGames = await userGameRepository.findOwnedGamesByUserId(userId, normalizedSearch);

    // Filtrér evt. slettede eller ikke-matchende spil fra (hvor populate giver null)
    return userGames
        .filter((entry) => entry.game_id)
        .map(toOwnedGame);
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

    return toOwnedGame(updatedUserGame);
};
