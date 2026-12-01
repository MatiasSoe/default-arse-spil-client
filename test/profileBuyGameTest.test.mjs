import { beforeAll, afterEach, afterAll, test, expect, vi } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

import { register, addCredits, getAuthenticatedUser } from "../src/Services/accountService";
import { buyGame, getOwnedGames } from "../src/Services/libraryService";

import User from "../src/Models/userModel";
import Game from "../src/Models/gameModel";
import UserGame from "../src/Models/userGameModel";

let database;

const createTestUser = async (credits = 0) => {
    const account = await register({
        username: "testuser",
        email: "test@test.com",
        password: "12345678"
    });

    if (credits > 0) {
        return await addCredits(account.id, credits);
    }

    return account;
};

const createTestGame = async (overrides = {}) => {
    return await Game.create({
        title: "Test Game",
        thumbnail: "https://example.com/game.png",
        genre: "Action",
        platform: "PC",
        price: 150,
        ...overrides
    });
};

beforeAll(async () => {
    database = await MongoMemoryServer.create();
    await mongoose.connect(database.getUri());
});

afterEach(async () => {
    await UserGame.deleteMany({});
    await Game.deleteMany({});
    await User.deleteMany({});
    vi.restoreAllMocks();
});

afterAll(async () => {
    await mongoose.disconnect();
    await database.stop();
});

test("user can buy a game when they have enough credits", async () => {
    const account = await createTestUser(200);
    const game = await createTestGame({ title: "Cyber Quest", price: 150 });

    await buyGame(account.id, game._id);

    const updatedUser = await getAuthenticatedUser(account.id);
    const ownedGames = await getOwnedGames(account.id);

    expect(updatedUser.credits).toBe(50);
    expect(ownedGames).toHaveLength(1);
    expect(ownedGames[0].id).toBe(game._id.toString());
    expect(ownedGames[0].title).toBe("Cyber Quest");
});

test("buying a game with exact credits leaves 0 credits", async () => {
    const account = await createTestUser(150);
    const game = await createTestGame({ price: 150 });

    await buyGame(account.id, game._id);

    const updatedUser = await getAuthenticatedUser(account.id);
    const ownedGames = await getOwnedGames(account.id);

    expect(updatedUser.credits).toBe(0);
    expect(ownedGames).toHaveLength(1);
});

test("rejects buying a game when user does not have enough credits", async () => {
    const account = await createTestUser(100);
    const game = await createTestGame({ price: 150 });

    await expect(buyGame(account.id, game._id))
        .rejects.toThrow("Insufficient credits to spend");

    const unchangedUser = await getAuthenticatedUser(account.id);
    const ownedGames = await getOwnedGames(account.id);

    expect(unchangedUser.credits).toBe(100);
    expect(ownedGames).toHaveLength(0);
});

test("rejects buying a game the user already owns without deducting credits", async () => {
    const account = await createTestUser(500);
    const game = await createTestGame({ title: "Cyber Quest", price: 150 });

    await buyGame(account.id, game._id);

    await expect(buyGame(account.id, game._id))
        .rejects.toThrow("User already owns this game");

    const userAfter = await getAuthenticatedUser(account.id);
    const ownedGames = await getOwnedGames(account.id);

    expect(userAfter.credits).toBe(350);
    expect(ownedGames).toHaveLength(1);
});

test("rejects buying a game that does not exist without deducting credits", async () => {
    const account = await createTestUser(200);
    const fakeGameId = new mongoose.Types.ObjectId();

    await expect(buyGame(account.id, fakeGameId))
        .rejects.toThrow("Game not found");

    const userAfter = await getAuthenticatedUser(account.id);
    const ownedGames = await getOwnedGames(account.id);

    expect(userAfter.credits).toBe(200);
    expect(ownedGames).toHaveLength(0);
});

test("user can buy a free game with 0 credits", async () => {
    const account = await createTestUser(0);
    const freeGame = await createTestGame({ title: "Free Arena", price: 0 });

    await buyGame(account.id, freeGame._id);

    const userAfter = await getAuthenticatedUser(account.id);
    const ownedGames = await getOwnedGames(account.id);

    expect(userAfter.credits).toBe(0);
    expect(ownedGames).toHaveLength(1);
    expect(ownedGames[0].title).toBe("Free Arena");
});

test("user can buy multiple different games", async () => {
    const account = await createTestUser(400);
    const firstGame = await createTestGame({ title: "Game One", price: 150 });
    const secondGame = await createTestGame({ title: "Game Two", price: 100 });

    await buyGame(account.id, firstGame._id);
    await buyGame(account.id, secondGame._id);

    const userAfter = await getAuthenticatedUser(account.id);
    const ownedGames = await getOwnedGames(account.id);

    expect(userAfter.credits).toBe(150);
    expect(ownedGames).toHaveLength(2);
});
