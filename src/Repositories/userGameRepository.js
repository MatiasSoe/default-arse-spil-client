const UserGame = require('../Models/userGameModel');
const escapeRegex = require('../utils/escapeRegex');
const { createGenreRegex } = require('../utils/genreUtils');

exports.createUserGame = async (userId, gameId) => {
    return await UserGame.create({
        user_id: userId,
        game_id: gameId
    });
};

exports.findByUserAndGame = async (userId, gameId) => {
    return await UserGame.findOne({
        user_id: userId,
        game_id: gameId
    });
};

exports.findOwnedGameByUserAndGameId = async (userId, gameId) => {
    return await UserGame.findOne({
        user_id: userId,
        game_id: gameId
    }).populate('game_id');
};

exports.deleteByUserAndGame = async (userId, gameId) => {
    return await UserGame.findOneAndDelete({
        user_id: userId,
        game_id: gameId
    });
};

exports.findOwnedGamesByUserId = async (userId, search, genre) => {
    const userGames = await UserGame.find({ user_id: userId })
        .populate('game_id')
        .sort({ purchasedAt: -1 }); //-1 sortere dem i faldende (desc)

    const normalizedSearch = typeof search === 'string' ? search.trim() : '';
    const normalizedGenre = typeof genre === 'string' ? genre.trim() : '';

    if (!normalizedSearch && !normalizedGenre) {
        return userGames;
    }

    const searchRegex = normalizedSearch ? new RegExp(`^${escapeRegex(normalizedSearch)}`, 'i') : null; // '^' matcher starten, 'i' er case-insensitive, escapeRegex håndterer specialtegn
    const genreRegex = normalizedGenre ? createGenreRegex(normalizedGenre) : null;

    return userGames.filter((entry) => {
        if (!entry.game_id) return false;

        if (genreRegex) {
            const matchesGenre = typeof entry.game_id.genre === 'string' && genreRegex.test(entry.game_id.genre);
            if (!matchesGenre) return false;
        }

        if (searchRegex) {
            const matchesOriginalTitle = typeof entry.game_id.title === 'string' && searchRegex.test(entry.game_id.title);
            const matchesCustomTitle = typeof entry.customTitle === 'string' && searchRegex.test(entry.customTitle);
            if (!matchesOriginalTitle && !matchesCustomTitle) return false;
        }

        return true;
    });
};

exports.findOwnedGenresByUserId = async (userId) => {
    const userGames = await UserGame.find({ user_id: userId })
        .populate({ path: 'game_id', select: 'genre' });

    return userGames
        .map((entry) => entry.game_id && entry.game_id.genre)
        .filter((genre) => typeof genre === 'string');
};

exports.updateCustomTitle = async (userId, gameId, customTitle) => {
    return await UserGame.findOneAndUpdate(
        { user_id: userId, game_id: gameId },
        { customTitle },
        { returnDocument: 'after' }
    ).populate('game_id');
};

exports.recordGamePlay = async (userId, gameId, playedAt = new Date(), addedMinutes = 0) => {
    const update = {
        $set: { lastPlayedAt: playedAt }
    };

    if (addedMinutes > 0) {
        update.$inc = { playTimeMinutes: addedMinutes };
    }

    return await UserGame.findOneAndUpdate(
        { user_id: userId, game_id: gameId },
        update,
        { returnDocument: 'after' }
    ).populate('game_id');
};

exports.updateFavoriteStatus = async (userId, gameId, isFavorite) => {
    return await UserGame.findOneAndUpdate(
        { user_id: userId, game_id: gameId, isFavorite: { $ne: isFavorite } },
        { $set: { isFavorite } },
        { returnDocument: 'after' }
    );
};
