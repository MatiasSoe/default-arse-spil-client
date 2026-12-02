const gameRepository = require('../Repositories/gameRepository');
const userGameRepository = require('../Repositories/userGameRepository');
const creditService = require('./creditService');
const AppError = require('../utils/AppError');

const REFUND_WINDOW_IN_MS = 14 * 24 * 60 * 60 * 1000;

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

exports.refundGame = async (userId, gameId) => {
    const game = await gameRepository.findById(gameId);
    if (!game) {
        throw new AppError('Game not found', 404);
    }

    const existingOwnership = await userGameRepository.findByUserAndGame(userId, game._id);
    if (!existingOwnership) {
        throw new AppError('Spillet blev ikke fundet i dit bibliotek', 404);
    }

    const purchasedAt = new Date(existingOwnership.purchasedAt).getTime();
    if (Number.isNaN(purchasedAt)) {
        throw new AppError('Købstidspunkt for spillet er ugyldigt', 500);
    }

    if (Date.now() - purchasedAt > REFUND_WINDOW_IN_MS) {
        throw new AppError('Refunderingsperioden på 14 dage er overskredet', 400);
    }

    await userGameRepository.deleteByUserAndGame(userId, game._id);
    const updatedUser = await creditService.addCredits(userId, game.price);

    return {
        credits: updatedUser.credits,
        gameId: game._id.toString()
    };
};
