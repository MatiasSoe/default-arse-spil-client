const mongoose = require('mongoose');
require('dotenv').config({
    path: require('node:path').resolve(__dirname, '..', '.env')
});
const Game = require('../src/Models/gameModel');
const migrateGameIds = require('./gameIdMigration');

const API_URL = 'https://www.freetogame.com/api/games';
const GAME_PRICES = [0, 50, 100, 150];

const getRandomPrice = () => GAME_PRICES[Math.floor(Math.random() * GAME_PRICES.length)];

// Hent data fra API og gem i MongoDB.
async function importGames() {
    try {
        const connectionString = process.env.MONGO_URI || process.env.MONGODB_URI;
        if (!connectionString) {
            throw new Error('MONGO_URI mangler i miljøet');
        }

        await mongoose.connect(connectionString);
        console.log('Forbundet til MongoDB...');

        const migratedCount = await migrateGameIds();
        if (migratedCount > 0) {
            console.log(`Migrerede ${migratedCount} eksisterende spil før import.`);
        }

        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(`API-fejl: ${response.status} ${response.statusText}`);
        }

        const games = await response.json();
        console.log(`Hentede ${games.length} spil fra API'et.`);

        const externalIds = games.map((game) => game.id);
        const existingGames = await Game.collection.find(
            { externalId: { $in: externalIds } },
            { projection: { externalId: 1, price: 1 } }
        ).toArray();
        const existingPrices = new Map(
            existingGames.map((game) => [game.externalId, game.price])
        );

        // Brug kun det eksterne id til at genkende allerede importerede spil.
        const operations = games.map(({ game_url, id: externalId, price: _apiPrice, ...gameData }) => {
            const priceIsMissing = !existingPrices.has(externalId)
                || existingPrices.get(externalId) == null;
            const update = {
                $set: { ...gameData, externalId },
                $setOnInsert: { price: getRandomPrice() }
            };

            if (priceIsMissing && existingPrices.has(externalId)) {
                update.$set.price = getRandomPrice();
            }

            return {
                updateOne: {
                    filter: { externalId },
                    update,
                    upsert: true
                }
            };
        });

        const result = await Game.bulkWrite(operations);
        console.log(
            `Færdig! Oprettet: ${result.upsertedCount}, Opdateret: ${result.modifiedCount}`
        );
    } catch (error) {
        console.error('Der opstod en fejl:', error);
        process.exitCode = 1;
    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
            console.log('Forbindelse til MongoDB lukket.');
        }
    }
}

importGames().catch((error) => {
    console.error('Importen kunne ikke gennemføres:', error);
    process.exitCode = 1;
});