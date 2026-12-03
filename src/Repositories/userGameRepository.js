const UserGame = require('../Models/userGameModel');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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

exports.findOwnedGamesByUserId = async (userId, search) => {
    const userGames = await UserGame.find({ user_id: userId })
        .populate('game_id')
        .sort({ purchasedAt: -1 }); //-1 sortere dem i faldende (desc)

    if (!search) {
        return userGames;
    }

    const searchRegex = new RegExp(`^${escapeRegex(search)}`, 'i'); // '^' matcher starten, 'i' er case-insensitive, escapeRegex håndterer specialtegn
    return userGames.filter((entry) => {
        if (!entry.game_id) return false;
        const matchesOriginalTitle = typeof entry.game_id.title === 'string' && searchRegex.test(entry.game_id.title);
        const matchesCustomTitle = typeof entry.customTitle === 'string' && searchRegex.test(entry.customTitle);
        return matchesOriginalTitle || matchesCustomTitle;
    });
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
