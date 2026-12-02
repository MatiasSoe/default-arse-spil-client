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
    validateBuyGame,
    validateGameIdParam
} = require('../Validators/libraryValidator');

router.get('/me', authenticate, profileController.handleGetMyProfile);
router.patch('/me', authenticate, validateUpdateData, profileController.handleUpdateProfile);
router.patch('/me/avatar', authenticate, uploadAvatar.single('avatar'), profileController.handleUploadAvatar);
router.get('/me/games', authenticate, validateLibraryQuery, profileController.handleGetMyGames);
router.patch('/me/games/:gameId', authenticate, validateGameTitleUpdate, libraryController.handleUpdateGameTitle);
router.post('/me/games', authenticate, validateBuyGame, profileController.handleBuyGame);
router.post('/me/games/:gameId/refund', authenticate, validateGameIdParam, profileController.handleRefundGame);
router.get('/me/overview', authenticate, profileController.handleGetProfileOverview);
router.post('/me/addCredits', authenticate, profileController.handleAddCredits)
router.get('/:id', validateId, profileController.handleGetProfileById);

module.exports = router;
