const path = require('node:path');
const express = require('express');
const router = express.Router();
const authenticateHtml = require('../../Middleware/authenticateHtml');

router.get('/', authenticateHtml, (_req, res) => {
    res.status(200).type('html').sendFile(path.join(__dirname, '../../Views/profile.html'));
});

module.exports = router;
