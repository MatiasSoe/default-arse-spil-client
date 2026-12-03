import { beforeAll, afterEach, afterAll, describe, test, expect } from 'vitest';
import { createRequire } from 'node:module';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

const require = createRequire(import.meta.url);

const User = require('../src/Models/userModel');
const Game = require('../src/Models/gameModel');
const UserGame = require('../src/Models/userGameModel');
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
        thumbnail: 'https://example.com/cyber-odyssey.png',
        short_description: 'Et futuristisk action-RPG i en åben verden.',
        genre: 'RPG',
        platform: 'PC (Windows)',
        publisher: 'DAMP Publishing',
        developer: 'Nordic Pixel Studio',
        release_date: '2025-11-14',
        price: 150,
        ...overrides
    });
}

describe('libraryService - personlige spildetaljer i biblioteket', () => {
    test('returnerer alle spillets detaljer og brugerens personlige data for et ejet spil', async () => {
        const user = await createUser();
        const game = await createGame();
        const purchasedAt = new Date('2026-11-20T10:15:00.000Z');
        const lastPlayedAt = new Date('2026-12-01T18:30:00.000Z');

        await UserGame.create({
            user_id: user._id,
            game_id: game._id,
            purchasedAt,
            customTitle: 'Mit Yndlingsspil',
            playTimeMinutes: 145,
            lastPlayedAt
        });

        const details = await libraryService.getOwnedGameDetails(user._id, game._id);

        expect(details).toEqual({
            id: game._id.toString(),
            title: 'Mit Yndlingsspil',
            originalTitle: 'Cyber Odyssey',
            customTitle: 'Mit Yndlingsspil',
            thumbnail: 'https://example.com/cyber-odyssey.png',
            short_description: 'Et futuristisk action-RPG i en åben verden.',
            genre: 'RPG',
            platform: 'PC (Windows)',
            publisher: 'DAMP Publishing',
            developer: 'Nordic Pixel Studio',
            release_date: '2025-11-14',
            price: 150,
            purchasedAt,
            playTimeMinutes: 145,
            lastPlayedAt,
            isFavorite: false
        });
    });

    test('returnerer standardværdier for spilletid (0), sidst spillet (null) og original titel hvis intet nickname er sat', async () => {
        const user = await createUser();
        const game = await createGame();

        await UserGame.create({
            user_id: user._id,
            game_id: game._id
        });

        const details = await libraryService.getOwnedGameDetails(user._id, game._id);

        expect(details.title).toBe('Cyber Odyssey');
        expect(details.originalTitle).toBe('Cyber Odyssey');
        expect(details.customTitle).toBeNull();
        expect(details.playTimeMinutes).toBe(0);
        expect(details.lastPlayedAt).toBeNull();
        expect(details.purchasedAt).toBeInstanceOf(Date);
    });

    test('viser kun den givne brugers egne personlige data når to brugere ejer samme spil', async () => {
        const userA = await createUser({ username: 'alice', email: 'alice@test.com' });
        const userB = await createUser({ username: 'bob', email: 'bob@test.com' });
        const game = await createGame();

        const alicePurchase = new Date('2026-11-10T09:00:00.000Z');
        const aliceLastPlayed = new Date('2026-11-29T20:00:00.000Z');
        const bobPurchase = new Date('2026-12-01T12:00:00.000Z');

        await UserGame.create({
            user_id: userA._id,
            game_id: game._id,
            purchasedAt: alicePurchase,
            customTitle: 'Alices Cyber',
            playTimeMinutes: 320,
            lastPlayedAt: aliceLastPlayed
        });

        await UserGame.create({
            user_id: userB._id,
            game_id: game._id,
            purchasedAt: bobPurchase,
            customTitle: null,
            playTimeMinutes: 15,
            lastPlayedAt: null
        });

        const detailsA = await libraryService.getOwnedGameDetails(userA._id, game._id);
        const detailsB = await libraryService.getOwnedGameDetails(userB._id, game._id);

        expect(detailsA.title).toBe('Alices Cyber');
        expect(detailsA.playTimeMinutes).toBe(320);
        expect(detailsA.purchasedAt).toEqual(alicePurchase);
        expect(detailsA.lastPlayedAt).toEqual(aliceLastPlayed);

        expect(detailsB.title).toBe('Cyber Odyssey');
        expect(detailsB.customTitle).toBeNull();
        expect(detailsB.playTimeMinutes).toBe(15);
        expect(detailsB.purchasedAt).toEqual(bobPurchase);
        expect(detailsB.lastPlayedAt).toBeNull();
    });

    test('afviser med 404 hvis brugeren ikke ejer spillet (selvom en anden bruger ejer det)', async () => {
        const owner = await createUser({ username: 'owner', email: 'owner@test.com' });
        const otherUser = await createUser({ username: 'other', email: 'other@test.com' });
        const game = await createGame();

        await UserGame.create({
            user_id: owner._id,
            game_id: game._id
        });

        await expect(libraryService.getOwnedGameDetails(otherUser._id, game._id))
            .rejects.toMatchObject({
                message: 'Spillet blev ikke fundet i dit bibliotek',
                status: 404
            });
    });

    test('afviser med 404 hvis brugeren ikke findes', async () => {
        const fakeUserId = new mongoose.Types.ObjectId();
        const game = await createGame();

        await expect(libraryService.getOwnedGameDetails(fakeUserId, game._id))
            .rejects.toMatchObject({
                message: 'Brugeren blev ikke fundet',
                status: 404
            });
    });

    test('playOwnedGame opdaterer sidst spillet og påvirker kun den givne bruger', async () => {
        const userA = await createUser({ username: 'alice', email: 'alice@test.com' });
        const userB = await createUser({ username: 'bob', email: 'bob@test.com' });
        const game = await createGame();

        await UserGame.create({
            user_id: userA._id,
            game_id: game._id,
            playTimeMinutes: 30,
            lastPlayedAt: null
        });

        await UserGame.create({
            user_id: userB._id,
            game_id: game._id,
            playTimeMinutes: 10,
            lastPlayedAt: null
        });

        const beforePlay = Date.now();
        const updatedA = await libraryService.playOwnedGame(userA._id, game._id, 25);
        const afterPlay = Date.now();

        expect(updatedA.lastPlayedAt).toBeInstanceOf(Date);
        expect(updatedA.lastPlayedAt.getTime()).toBeGreaterThanOrEqual(beforePlay);
        expect(updatedA.lastPlayedAt.getTime()).toBeLessThanOrEqual(afterPlay);
        expect(updatedA.playTimeMinutes).toBe(55);

        const unchangedB = await libraryService.getOwnedGameDetails(userB._id, game._id);
        expect(unchangedB.lastPlayedAt).toBeNull();
        expect(unchangedB.playTimeMinutes).toBe(10);
    });

    test('playOwnedGame opdaterer sidst spillet uden at ændre spilletid når minutes udelades', async () => {
        const user = await createUser();
        const game = await createGame();

        await UserGame.create({
            user_id: user._id,
            game_id: game._id,
            playTimeMinutes: 42,
            lastPlayedAt: null
        });

        const updated = await libraryService.playOwnedGame(user._id, game._id);

        expect(updated.lastPlayedAt).toBeInstanceOf(Date);
        expect(updated.playTimeMinutes).toBe(42);
    });

    test('playOwnedGame afviser med 404 hvis brugeren ikke ejer spillet', async () => {
        const user = await createUser();
        const game = await createGame();

        await expect(libraryService.playOwnedGame(user._id, game._id))
            .rejects.toMatchObject({
                message: 'Spillet blev ikke fundet i dit bibliotek',
                status: 404
            });
    });

    test('updateOwnedGameTitle bevarer originalTitle og opdaterer nickname korrekt', async () => {
        const user = await createUser();
        const game = await createGame({ title: 'Original Title' });

        await UserGame.create({
            user_id: user._id,
            game_id: game._id
        });

        const updated = await libraryService.updateOwnedGameTitle(user._id, game._id, 'Mit Nickname');

        expect(updated.title).toBe('Mit Nickname');
        expect(updated.customTitle).toBe('Mit Nickname');
        expect(updated.originalTitle).toBe('Original Title');
    });
});

describe('libraryService - søgning i bibliotek på både titel og nickname', () => {
    test('kan søge på et spils nickname (case-insensitive)', async () => {
        const user = await createUser();
        const game1 = await createGame({ title: 'Cyber Odyssey' });
        const game2 = await createGame({ title: 'Forest Runner' });

        await UserGame.create({
            user_id: user._id,
            game_id: game1._id,
            customTitle: 'Yndlingsspillet'
        });
        await UserGame.create({
            user_id: user._id,
            game_id: game2._id
        });

        const results = await libraryService.getOwnedGames(user._id, 'yndlings');

        expect(results).toHaveLength(1);
        expect(results[0].id).toBe(game1._id.toString());
        expect(results[0].title).toBe('Yndlingsspillet');
    });

    test('kan stadig søge på spillets originale titel selvom det har et nickname', async () => {
        const user = await createUser();
        const game = await createGame({ title: 'Cyber Odyssey' });

        await UserGame.create({
            user_id: user._id,
            game_id: game._id,
            customTitle: 'Yndlingsspillet'
        });

        const results = await libraryService.getOwnedGames(user._id, 'cyber');

        expect(results).toHaveLength(1);
        expect(results[0].id).toBe(game._id.toString());
        expect(results[0].title).toBe('Yndlingsspillet');
    });

    test('en anden brugers nickname på samme spil giver ikke match i egen søgning', async () => {
        const userA = await createUser({ username: 'alice', email: 'alice@test.com' });
        const userB = await createUser({ username: 'bob', email: 'bob@test.com' });
        const game = await createGame({ title: 'Cyber Odyssey' });

        await UserGame.create({
            user_id: userA._id,
            game_id: game._id,
            customTitle: 'Alices Hemmelige Navn'
        });
        await UserGame.create({
            user_id: userB._id,
            game_id: game._id
        });

        const resultsForB = await libraryService.getOwnedGames(userB._id, 'alices');
        expect(resultsForB).toHaveLength(0);
    });

    test('håndterer specialtegn i nickname-søgning sikkert', async () => {
        const user = await createUser();
        const game = await createGame({ title: 'Space Sim' });

        await UserGame.create({
            user_id: user._id,
            game_id: game._id,
            customTitle: 'C++ Arena (Pro)'
        });

        const results = await libraryService.getOwnedGames(user._id, 'C++');
        expect(results).toHaveLength(1);
        expect(results[0].title).toBe('C++ Arena (Pro)');
    });
});
