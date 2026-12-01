const userRepository = require('../Repositories/userRepository');
const AppError = require('../utils/AppError');

const toSafeUser = (user) => ({
    id: user._id,
    username: user.username,
    email: user.email,
    credits: user.credits,
    imageUrl: user.imageUrl,
    description: user.description ?? ''
});

exports.addCredits = async (userId, amount) => {
    const user = await userRepository.getUserById(userId);
    if (!user) {
        throw new AppError('Brugeren findes ikke længere', 401);
    }

    if (amount < 0) {
        throw new AppError('Credits must be a positive whole number', 400);
    }

    const updatedUser = await userRepository.addCredits(userId, amount);
    if (!updatedUser) {
        throw new AppError('Brugeren findes ikke længere', 401);
    }

    return toSafeUser(updatedUser);
};

exports.spendCredits = async (userId, amount) => {
    const user = await userRepository.getUserById(userId);
    if (!user) {
        throw new AppError('Brugeren findes ikke længere', 401);
    }

    if (amount < 0) {
        throw new AppError('Cannot spend negative credits', 400);
    }

    if (user.credits < amount) {
        throw new AppError('Insufficient credits to spend', 400);
    }

    const updatedUser = await userRepository.spendCredits(userId, amount);
    if (!updatedUser) {
        throw new AppError('Brugeren findes ikke længere', 401);
    }

    return toSafeUser(updatedUser);
};
