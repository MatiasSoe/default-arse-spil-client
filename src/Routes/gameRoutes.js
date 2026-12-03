const express = require('express');
const gameController = require('../Controllers/gameController');
const { validateStoreQuery } = require('../Validators/gameValidator');

const router = express.Router();

router.get('/', gameController.handleGetAllGames);
router.get('/store', validateStoreQuery, gameController.getStoreGames);
router.get('/store/:id', gameController.getGameById);
router.get('/:id', gameController.getGameById);

module.exports = router;
