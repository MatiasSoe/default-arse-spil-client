const userRepository = require('../Repositories/userRepository');
const gameRepository = require('../Repositories/gameRepository');
const userGameRepository = require('../Repositories/userGameRepository');
const accountService = require('./accountService');
const AppError = require('../utils/AppError');

const toOwnedGame = (userGame) => ({
    id: userGame.game_id._id.toString(),
    title: userGame.game_id.title,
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

exports.buyGame = async (userId, gameId) => {
    const game = await gameRepository.findById(gameId);
    if (!game) {
        throw new AppError('Game not found', 404);
    }

    const existingOwnership = await userGameRepository.findByUserAndGame(userId, game._id);
    if (existingOwnership) {
        throw new AppError('User already owns this game', 409);
    }

    const updatedUser = await accountService.spendCredits(userId, game.price);
    await userGameRepository.createUserGame(userId, game._id);

    return {
        credits: updatedUser.credits,
        gameId: game._id.toString()
    };
};
