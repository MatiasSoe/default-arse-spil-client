const Game = require('../Models/gameModel');
const escapeRegex = require('../utils/escapeRegex');
const { createGenreRegex } = require('../utils/genreUtils');

const findAll = async () => {
    return await Game.find();
};

const findByTitleSearch = async (search) => {
    const searchRegex = new RegExp(escapeRegex(search), 'i');
    return await Game.find({ title: { $regex: searchRegex } });
};

const findByTitleSearchAndGenre = async (search, genre) => {
    const searchRegex = new RegExp(escapeRegex(search), 'i');
    const genreRegex = createGenreRegex(genre);
    return await Game.find({
        title: { $regex: searchRegex },
        genre: { $regex: genreRegex }
    });
};

const findById = async (id) => {
    return await Game.findById(id);
};

const findByGenre = async (genre) => {
    const genreRegex = createGenreRegex(genre);
    return await Game.find({ genre: { $regex: genreRegex } });
};

const findDistinctGenres = async () => {
    return await Game.distinct('genre');
};

module.exports = {
    findAll,
    findByTitleSearch,
    findByTitleSearchAndGenre,
    findById,
    findByGenre,
    findDistinctGenres
};
