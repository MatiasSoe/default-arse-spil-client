const express = require('express');
const router = express.Router();
const authenticateHome = require('../../Middleware/authenticateHome');
const path = require("node:path");


router.get('/home', authenticateHome, (req, res) => {
    res.redirect('/store/');
});

module.exports = router;