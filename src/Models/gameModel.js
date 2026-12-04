const mongoose = require('mongoose');

const gameSchema = new mongoose.Schema({
    externalId: { type: Number, unique: true, sparse: true },
    title: { type: String, required: true },
    thumbnail: { type: String, required: true },
    short_description: String,
    genre: { type: String, required: true },
    platform: String,
    publisher: String,
    developer: String,
    release_date: String,
    price: {
        type: Number,
        required: true,
        min: [0, 'Prisen kan ikke være mindre end 0'],
        validate: {
            validator: value => Number.isInteger(value),
            message: 'Prisen skal være et heltal'
        }
    }
});

module.exports = mongoose.models.Game || mongoose.model('Game', gameSchema);
