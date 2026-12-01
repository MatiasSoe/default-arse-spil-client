const express = require('express');
const router = express.Router();
const profileController = require('../Controllers/profileController');

const authenticate = require('../Middleware/authenticate');
const { validateId } = require('../Middleware/validateUser');
const { validateUpdateData } = require('../Validators/profileValidator');
const { uploadAvatar } = require('../Middleware/uploadAvatar');
const { validateLibraryQuery, validateBuyGame } = require('../Validators/libraryValidator');

router.get('/me', authenticate, profileController.handleGetMyProfile);
router.patch('/me', authenticate, validateUpdateData, profileController.handleUpdateProfile);
router.patch('/me/avatar', authenticate, uploadAvatar.single('avatar'), profileController.handleUploadAvatar);
router.get('/me/games', authenticate, validateLibraryQuery, profileController.handleGetMyGames);
router.post('/me/games', authenticate, validateBuyGame, profileController.handleBuyGame);
router.get('/:id', validateId, profileController.handleGetProfileById);

module.exports = router;
