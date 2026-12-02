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

exports.deleteByUserAndGame = async (userId, gameId) => {
    return await UserGame.findOneAndDelete({
        user_id: userId,
        game_id: gameId
    });
};

exports.findOwnedGamesByUserId = async (userId, search) => {
    const populateOptions = { path: 'game_id' };

    if (search) {
        populateOptions.match = {
            title: { $regex: `^${escapeRegex(search)}`, $options: 'i' } //'^' betyder at det er søges på starter med det man søger
        };                                                              //'$options: 'i'' gør at querien ikke er case sensitive
    }                                                                   // 'escapeRegex' undlader speciel tegn såsom *,+

    return await UserGame.find({ user_id: userId })
        .populate(populateOptions)
        .sort({ purchasedAt: -1 }); //-1 sortere dem i faldende (desc)
};

exports.updateCustomTitle = async (userId, gameId, customTitle) => {
    return await UserGame.findOneAndUpdate(
        { user_id: userId, game_id: gameId },
        { customTitle },
        { returnDocument: 'after' }
    ).populate('game_id');
};

