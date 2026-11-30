const mongoose = require('mongoose');

const migrateGameIds = async () => {
    const games = mongoose.connection.collection('games');
    const collectionExists = await mongoose.connection.db
        .listCollections({ name: 'games' }, { nameOnly: true })
        .hasNext();

    if (!collectionExists) {
        await mongoose.connection.db.createCollection('games');
    }

    const ambiguousDocument = await games.findOne({
        id: { $exists: true },
        externalId: { $exists: true }
    });
    if (ambiguousDocument) {
        throw new Error(
            'Migrationen stoppede: mindst ét spil har både id og externalId. ' +
            'Kontrollér dokumentet manuelt før migrationen køres igen.'
        );
    }

    const duplicateExternalId = await games.aggregate([
        {
            $project: {
                identifiers: {
                    $filter: {
                        input: ['$id', '$externalId'],
                        as: 'identifier',
                        cond: { $ne: [{ $ifNull: ['$$identifier', null] }, null] }
                    }
                }
            }
        },
        { $unwind: '$identifiers' },
        { $group: { _id: '$identifiers', count: { $sum: 1 } } },
        { $match: { count: { $gt: 1 } } },
        { $limit: 1 }
    ]).next();
    if (duplicateExternalId) {
        throw new Error(
            `Migrationen stoppede: eksternt spil-id ${duplicateExternalId._id} ` +
            'forekommer mere end én gang.'
        );
    }

    const indexes = await games.indexes();
    for (const index of indexes) {
        if (index.key.id !== undefined) {
            await games.dropIndex(index.name);
        }
    }

    const result = await games.updateMany(
        { id: { $exists: true }, externalId: { $exists: false } },
        { $rename: { id: 'externalId' } }
    );

    await games.createIndex(
        { externalId: 1 },
        { name: 'externalId_1', unique: true, sparse: true }
    );

    return result.modifiedCount;
};

module.exports = migrateGameIds;
