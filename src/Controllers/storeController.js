const renderView = require('../utils/renderView');

exports.getStorePage = async (_req, res) => {
    await renderView(res, 'store.html', 'store');
}

exports.getGameInfo = async (_req, res) => {
    await renderView(res, 'gameInfo.html', 'store');
}