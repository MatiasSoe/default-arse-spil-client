const express = require('express');
const router = express.Router();
const authenticateHtml = require('../../Middleware/authenticateHtml');
const libraryController = require('../../Controllers/libraryController');

router.get('/', authenticateHtml, libraryController.getLibraryPage);

module.exports = router;
