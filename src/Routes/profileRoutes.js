const express = require('express');
const router = express.Router();
const profileController = require('../Controllers/profileController');
const libraryController = require('../Controllers/libraryController');

const authenticate = require('../Middleware/authenticate');
const { validateId } = require('../Middleware/validateUser');
const { validateUpdateData } = require('../Validators/profileValidator');
const { uploadAvatar } = require('../Middleware/uploadAvatar');
const {
    validateLibraryQuery,
    validateGameTitleUpdate,
    validatePlayGame,
    validateBuyGame,
    validateGameIdParam
} = require('../Validators/libraryValidator');

router.get('/me', authenticate, profileController.handleGetMyProfile);
router.patch('/me', authenticate, validateUpdateData, profileController.handleUpdateProfile);
router.patch('/me/avatar', authenticate, uploadAvatar.single('avatar'), profileController.handleUploadAvatar);
router.get('/me/games', authenticate, validateLibraryQuery, profileController.handleGetMyGames);
router.get('/me/games/genres', authenticate, libraryController.handleGetOwnedGameGenres);
router.patch('/me/games/favorite/add/:gameId', authenticate, validateGameIdParam, libraryController.handleAddGameFavorite);
router.patch('/me/games/favorite/remove/:gameId', authenticate, validateGameIdParam, libraryController.handleRemoveGameFavorite);
router.get('/me/games/:gameId', authenticate, validateGameIdParam, libraryController.handleGetOwnedGameDetails);
router.patch('/me/games/:gameId', authenticate, validateGameIdParam, validateGameTitleUpdate, libraryController.handleUpdateGameTitle);
router.post('/me/games', authenticate, validateBuyGame, profileController.handleBuyGame);
router.post('/me/games/:gameId/play', authenticate, validateGameIdParam, validatePlayGame, libraryController.handlePlayGame);
router.post('/me/games/:gameId/refund', authenticate, validateGameIdParam, profileController.handleRefundGame);
router.get('/me/overview', authenticate, profileController.handleGetProfileOverview);
router.post('/me/addCredits', authenticate, profileController.handleAddCredits);
router.get('/:id', validateId, profileController.handleGetProfileById);

module.exports = router;
