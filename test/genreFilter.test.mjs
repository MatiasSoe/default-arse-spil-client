import { beforeAll, afterEach, afterAll, describe, test, expect } from 'vitest';
import { createRequire } from 'node:module';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

const require = createRequire(import.meta.url);

const User = require('../src/Models/userModel');
const Game = require('../src/Models/gameModel');
const UserGame = require('../src/Models/userGameModel');
const gameService = require('../src/Services/gameService');
const libraryService = require('../src/Services/libraryService');

let database;

beforeAll(async () => {
    database = await MongoMemoryServer.create();
    await mongoose.connect(database.getUri());
});

afterEach(async () => {
    await UserGame.deleteMany({});
    await User.deleteMany({});
    await Game.deleteMany({});
});

afterAll(async () => {
    await mongoose.disconnect();
    await database.stop();
});

async function createUser(overrides = {}) {
    return await User.create({
        username: 'gamer1',
        email: 'gamer1@test.com',
        password: 'hashedpassword123',
        ...overrides
    });
}

async function createGame(overrides = {}) {
    return await Game.create({
        title: 'Cyber Odyssey',
        thumbnail: 'https://example.com/game.png',
        short_description: 'Et testspil.',
        genre: 'RPG',
        platform: 'PC (Windows)',
        price: 150,
        ...overrides
    });
}

describe('Store - genre-filtrering og genrer til dropdown (integration)', () => {
    test('returnerer alle spil grupperet efter genre når genre udelades eller er tom', async () => {
        await createGame({ title: 'Cyber Odyssey', genre: 'RPG' });
        await createGame({ title: 'Laser Strike', genre: 'Shooter' });

        const withoutGenre = await gameService.getGamesGroupedByGenre();
        const withEmptyGenre = await gameService.getGamesGroupedByGenre('', '   ');

        expect(Object.keys(withoutGenre).sort()).toEqual(['RPG', 'Shooter']);
        expect(Object.keys(withEmptyGenre).sort()).toEqual(['RPG', 'Shooter']);
    });

    test('filtrerer butikkens spil præcist på valgt genre (case-insensitive) uden delmatch på andre genrer', async () => {
        await createGame({ title: 'Cyber Odyssey', genre: 'RPG' });
        await createGame({ title: 'World of Heroes', genre: 'MMORPG' });
        await createGame({ title: 'Blade Quest', genre: 'Action RPG' });
        await createGame({ title: 'Laser Strike', genre: 'Shooter' });

        const result = await gameService.getGamesGroupedByGenre('', 'rpg');

        expect(Object.keys(result)).toEqual(['RPG']);
        expect(result.RPG).toHaveLength(1);
        expect(result.RPG[0].title).toBe('Cyber Odyssey');
    });

    test('kombinerer titelsøgning og genrefilter i butikken', async () => {
        await createGame({ title: 'Cyber Odyssey', genre: 'RPG' });
        await createGame({ title: 'Cyber Strike', genre: 'Shooter' });
        await createGame({ title: 'Dragon Quest', genre: 'RPG' });

        const result = await gameService.getGamesGroupedByGenre('cyber', 'RPG');

        expect(Object.keys(result)).toEqual(['RPG']);
        expect(result.RPG).toHaveLength(1);
        expect(result.RPG[0].title).toBe('Cyber Odyssey');
    });

    test('returnerer tomt objekt når ingen spil i butikken matcher den valgte genre', async () => {
        await createGame({ title: 'Cyber Odyssey', genre: 'RPG' });

        const result = await gameService.getGamesGroupedByGenre('', 'Racing');

        expect(result).toEqual({});
    });

    test('håndterer specialtegn og whitespace i genrenavne sikkert', async () => {
        await createGame({ title: 'Star Forge', genre: 'Sci-Fi (C++)' });
        await createGame({ title: 'Guild Realm', genre: 'MMORPG ' });

        const specialResult = await gameService.getGamesGroupedByGenre('', 'Sci-Fi (C++)');
        expect(specialResult['Sci-Fi (C++)']).toHaveLength(1);
        expect(specialResult['Sci-Fi (C++)'][0].title).toBe('Star Forge');

        const trimmedResult = await gameService.getGamesGroupedByGenre('', 'MMORPG');
        expect(trimmedResult.MMORPG).toHaveLength(1);
        expect(trimmedResult.MMORPG[0].title).toBe('Guild Realm');
    });

    test('getAvailableGenres returnerer unikke, trimmede og alfabetisk sorterede genrer fra butikken', async () => {
        await createGame({ title: 'Game 1', genre: 'Shooter' });
        await createGame({ title: 'Game 2', genre: 'RPG' });
        await createGame({ title: 'Game 3', genre: '  rpg  ' });
        await createGame({ title: 'Game 4', genre: 'Action RPG' });
        await createGame({ title: 'Game 5', genre: 'Strategy' });

        const genres = await gameService.getAvailableGenres();

        expect(genres).toEqual(['Action RPG', 'RPG', 'Shooter', 'Strategy']);
    });

    test('getAvailableGenres returnerer tom liste når der ingen spil er i butikken', async () => {
        const genres = await gameService.getAvailableGenres();
        expect(genres).toEqual([]);
    });
});

describe('Bibliotek - genre-filtrering og genrer til dropdown (integration)', () => {
    test('returnerer alle brugerens ejede spil når genre udelades eller er tom', async () => {
        const user = await createUser();
        const rpg = await createGame({ title: 'Cyber Odyssey', genre: 'RPG' });
        const shooter = await createGame({ title: 'Laser Strike', genre: 'Shooter' });

        await UserGame.create({ user_id: user._id, game_id: rpg._id });
        await UserGame.create({ user_id: user._id, game_id: shooter._id });

        const all = await libraryService.getOwnedGames(user._id);
        const emptyGenre = await libraryService.getOwnedGames(user._id, '', '   ');

        expect(all).toHaveLength(2);
        expect(emptyGenre).toHaveLength(2);
    });

    test('filtrerer brugerens bibliotek præcist på genre (case-insensitive) uden delmatch', async () => {
        const user = await createUser();
        const rpg = await createGame({ title: 'Cyber Odyssey', genre: 'RPG' });
        const mmorpg = await createGame({ title: 'World of Heroes', genre: 'MMORPG' });
        const shooter = await createGame({ title: 'Laser Strike', genre: 'Shooter' });

        await UserGame.create({ user_id: user._id, game_id: rpg._id });
        await UserGame.create({ user_id: user._id, game_id: mmorpg._id });
        await UserGame.create({ user_id: user._id, game_id: shooter._id });

        const filtered = await libraryService.getOwnedGames(user._id, '', 'rpg');

        expect(filtered).toHaveLength(1);
        expect(filtered[0].id).toBe(rpg._id.toString());
        expect(filtered[0].genre).toBe('RPG');
    });

    test('kombinerer genrefilter med søgning på både original titel og nickname', async () => {
        const user = await createUser();
        const rpg1 = await createGame({ title: 'Cyber Odyssey', genre: 'RPG' });
        const rpg2 = await createGame({ title: 'Forest Tale', genre: 'RPG' });
        const shooter = await createGame({ title: 'Cyber Strike', genre: 'Shooter' });

        await UserGame.create({ user_id: user._id, game_id: rpg1._id });
        await UserGame.create({ user_id: user._id, game_id: rpg2._id, customTitle: 'Cyber Favorit' });
        await UserGame.create({ user_id: user._id, game_id: shooter._id });

        const filtered = await libraryService.getOwnedGames(user._id, 'cyber', 'RPG');

        expect(filtered).toHaveLength(2);
        expect(filtered.map((g) => g.title).sort()).toEqual(['Cyber Favorit', 'Cyber Odyssey']);
    });

    test('bevarer sortering efter købsdato (nyeste først) og returnerer kun brugerens egne spil', async () => {
        const userA = await createUser({ username: 'alice', email: 'alice@test.com' });
        const userB = await createUser({ username: 'bob', email: 'bob@test.com' });
        const olderRpg = await createGame({ title: 'Old RPG', genre: 'RPG' });
        const newerRpg = await createGame({ title: 'New RPG', genre: 'RPG' });
        const bobsRpg = await createGame({ title: 'Bob RPG', genre: 'RPG' });

        await UserGame.create({
            user_id: userA._id,
            game_id: olderRpg._id,
            purchasedAt: new Date('2026-10-01T10:00:00.000Z')
        });
        await UserGame.create({
            user_id: userA._id,
            game_id: newerRpg._id,
            purchasedAt: new Date('2026-11-01T10:00:00.000Z')
        });
        await UserGame.create({
            user_id: userB._id,
            game_id: bobsRpg._id,
            purchasedAt: new Date('2026-12-01T10:00:00.000Z')
        });

        const result = await libraryService.getOwnedGames(userA._id, '', 'RPG');

        expect(result.map((g) => g.title)).toEqual(['New RPG', 'Old RPG']);
    });

    test('returnerer tom liste når brugeren ikke ejer spil i den valgte genre', async () => {
        const user = await createUser();
        const rpg = await createGame({ title: 'Cyber Odyssey', genre: 'RPG' });
        await UserGame.create({ user_id: user._id, game_id: rpg._id });

        const result = await libraryService.getOwnedGames(user._id, '', 'Racing');

        expect(result).toEqual([]);
    });

    test('håndterer specialtegn og slettede spil-referencer sikkert i bibliotekets genrefilter', async () => {
        const user = await createUser();
        const specialGame = await createGame({ title: 'Star Forge', genre: 'Sci-Fi (C++)' });
        const deletedGame = await createGame({ title: 'Deleted Game', genre: 'Sci-Fi (C++)' });

        await UserGame.create({ user_id: user._id, game_id: specialGame._id });
        await UserGame.create({ user_id: user._id, game_id: deletedGame._id });
        await Game.findByIdAndDelete(deletedGame._id);

        const result = await libraryService.getOwnedGames(user._id, '', 'Sci-Fi (C++)');

        expect(result).toHaveLength(1);
        expect(result[0].title).toBe('Star Forge');
    });

    test('getOwnedGameGenres returnerer kun unikke, sorterede genrer for brugerens egne spil', async () => {
        const userA = await createUser({ username: 'alice', email: 'alice@test.com' });
        const userB = await createUser({ username: 'bob', email: 'bob@test.com' });

        const rpg1 = await createGame({ title: 'RPG 1', genre: 'RPG' });
        const rpg2 = await createGame({ title: 'RPG 2', genre: ' rpg ' });
        const shooter = await createGame({ title: 'Shooter 1', genre: 'Shooter' });
        const racing = await createGame({ title: 'Racing 1', genre: 'Racing' });
        const unowned = await createGame({ title: 'Strategy 1', genre: 'Strategy' });
        const deleted = await createGame({ title: 'Ghost Game', genre: 'Horror' });

        await UserGame.create({ user_id: userA._id, game_id: shooter._id });
        await UserGame.create({ user_id: userA._id, game_id: rpg1._id });
        await UserGame.create({ user_id: userA._id, game_id: rpg2._id });
        await UserGame.create({ user_id: userA._id, game_id: deleted._id });
        await UserGame.create({ user_id: userB._id, game_id: racing._id });
        await Game.findByIdAndDelete(deleted._id);

        // unowned er bevidst ikke købt af nogen bruger
        expect(unowned).toBeTruthy();

        const genresA = await libraryService.getOwnedGameGenres(userA._id);
        const genresB = await libraryService.getOwnedGameGenres(userB._id);

        expect(genresA).toEqual(['RPG', 'Shooter']);
        expect(genresB).toEqual(['Racing']);
    });

    test('getOwnedGameGenres returnerer tom liste når brugeren ikke ejer nogen spil', async () => {
        const user = await createUser();

        const genres = await libraryService.getOwnedGameGenres(user._id);

        expect(genres).toEqual([]);
    });

    test('getOwnedGameGenres kaster 404 når brugeren ikke findes', async () => {
        const fakeUserId = new mongoose.Types.ObjectId();

        await expect(libraryService.getOwnedGameGenres(fakeUserId))
            .rejects.toMatchObject({
                message: 'Brugeren blev ikke fundet',
                status: 404
            });
    });
});
