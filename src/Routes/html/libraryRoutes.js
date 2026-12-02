const express = require('express');
const router = express.Router();
const authenticateHtml = require('../../Middleware/authenticateHtml');
const libraryController = require('../../Controllers/libraryController');

router.get('/', authenticateHtml, libraryController.getLibraryPage);
router.get('/game/:id', authenticateHtml, libraryController.getLibraryGamePage);

module.exports = router;
