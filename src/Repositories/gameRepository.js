const Game = require('../Models/gameModel');
const escapeRegex = require('../utils/escapeRegex');

const findAll = async () => {
    return await Game.find();
};

const findByTitleSearch = async (search) => {
    const searchRegex = new RegExp(escapeRegex(search), 'i');
    return await Game.find({ title: { $regex: searchRegex } });
};

const findById = async (id) => {
    return await Game.findById(id);
};

const findByGenre = async (genre) => {
    return await Game.find({ genre });
};

module.exports = {
    findAll,
    findByTitleSearch,
    findById,
    findByGenre
};
