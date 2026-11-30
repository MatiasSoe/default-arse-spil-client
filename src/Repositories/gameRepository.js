const Game = require('../Models/gameModel');


const findAll = async () => {
    return await Game.find();
};

const findById = async (id) => {
    return await Game.findById(id);
};

const findByGenre = async (genre) => {
    return await Game.find({ genre });
};

module.exports = {
    findAll,
    findById,
    findByGenre
}




