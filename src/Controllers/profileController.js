const profileService = require('../Services/profileService');
const libraryService = require('../Services/libraryService');
const purchaseService = require('../Services/purchaseService');
const creditService = require('../Services/creditService');

// min profil
exports.handleGetMyProfile = async (req, res, next) => {
    try {
        const profile = await profileService.getProfile(req.auth.userId);
        res.status(200).json({ profile });
    } catch (error) {
        next(error);
    }
};


exports.handleGetProfileById = async (req, res, next) => {
    try {
        const profile = await profileService.getProfile(req.params.id);
        res.status(200).json({ profile });
    } catch (error) {
        next(error);
    }
};


exports.handleUpdateDescription = async (req, res, next) => {
    try {

        const profile = await profileService.UpdateUser(req.body.description, req.auth.userId);
        res.status(200).json({ profile });
    } catch (error) {
        next(error);
    }
};

exports.handleUpdateProfile = async (req, res, next) => {
    try {
        const profile = await profileService.UpdateProfile(req.body, req.auth.userId);
        res.status(200).json({ profile });
    } catch (error) {
        next(error);
    }
};

exports.handleUploadAvatar = async (req, res, next) => {
    try {
        const profile = await profileService.updateAvatar(req.auth.userId, req.file);
        res.status(200).json({ profile });
    } catch (error) {
        next(error);
    }
};

exports.handleGetMyGames = async (req, res, next) => {
    try {
        const search = req.validatedQuery ? req.validatedQuery.search : req.query.search;
        const genre = req.validatedQuery ? req.validatedQuery.genre : req.query.genre;
        const games = await libraryService.getOwnedGames(req.auth.userId, search, genre);
        res.status(200).json({ games });
    } catch (error) {
        next(error);
    }
};

exports.handleBuyGame = async (req, res, next) => {
    try {
        const purchase = await purchaseService.buyGame(req.auth.userId, req.body.gameId);
        res.status(201).json({ purchase });
    } catch (error) {
        next(error);
    }
};

exports.handleRefundGame = async (req, res, next) => {
    try {
        const refund = await purchaseService.refundGame(req.auth.userId, req.params.gameId);
        res.status(200).json({ refund });
    } catch (error) {
        next(error);
    }
};

exports.handleGetProfileOverview = async (req, res, next) => {
    try {
        const overview = await profileService.getProfileOverview(req.auth.userId);
        res.status(200).json({ overview });
    } catch (error) {
        next(error);
    }
};

exports.handleAddCredits = async (req, res, next) => {
    const creditsToAdd = 100;
    try {
        const updatedUser = await creditService.addCredits(req.auth.userId, creditsToAdd);
        res.status(200).json({ credits: updatedUser.credits });
    } catch (error) {
        next(error);
    }
}
