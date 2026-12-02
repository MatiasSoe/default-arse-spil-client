const express = require('express');
const router = express.Router();
const authenticateHtml = require('../../Middleware/authenticateHtml');
const renderView = require('../../utils/renderView');

router.get('/', authenticateHtml, async (_req, res) => {
    await renderView(res, 'profile.html', 'profile');
});

module.exports = router;
