const express = require('express');
const router = express.Router();
const profileController = require('../Controllers/profileController');

const authenticate = require('../Middelware/authenticate');
const { validateId } = require('../Middelware/validateUser');
const { validateUpdateData } = require('../Validators/profileValidator');
const { uploadAvatar } = require('../Middelware/uploadAvatar');

router.get('/me', authenticate, profileController.handleGetMyProfile);
router.patch('/me', authenticate, validateUpdateData, profileController.handleUpdateProfile);
router.patch('/me/avatar', authenticate, uploadAvatar.single('avatar'), profileController.handleUploadAvatar);
router.get('/:id', validateId, profileController.handleGetProfileById);

module.exports = router;
