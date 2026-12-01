const gameRepository = require('../Repositories/gameRepository');
const userGameRepository = require('../Repositories/userGameRepository');
const creditService = require('./creditService');
const AppError = require('../utils/AppError');

exports.buyGame = async (userId, gameId) => {
    const game = await gameRepository.findById(gameId);
    if (!game) {
        throw new AppError('Game not found', 404);
    }

    const existingOwnership = await userGameRepository.findByUserAndGame(userId, game._id);
    if (existingOwnership) {
        throw new AppError('User already owns this game', 409);
    }

    const updatedUser = await creditService.spendCredits(userId, game.price);
    await userGameRepository.createUserGame(userId, game._id);

    return {
        credits: updatedUser.credits,
        gameId: game._id.toString()
    };
};
