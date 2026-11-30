require('dotenv').config({
    path: require('node:path').resolve(__dirname, '..', '.env')
});
const mongoose = require('mongoose');
const migrateGameIds = require('./gameIdMigration');

const runMigration = async () => {
    const connectionString = process.env.MONGO_URI || process.env.MONGODB_URI;
    if (!connectionString) {
        throw new Error('MONGO_URI mangler i miljøet');
    }

    try {
        await mongoose.connect(connectionString);
        const migratedCount = await migrateGameIds();
        console.log(`Migrerede ${migratedCount} spil.`);
        console.log('MongoDB _id og eksisterende user_games-referencer er bevaret.');
    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    }
};

runMigration().catch((error) => {
    console.error('Spil-id-migrationen kunne ikke gennemføres:', error);
    process.exitCode = 1;
});
