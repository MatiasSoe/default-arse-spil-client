import { beforeAll, afterEach, afterAll, test, expect, vi } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

import { register, getAuthenticatedUser } from "../src/Services/accountService";
import { addCredits } from "../src/Services/creditService";
import { buyGame, refundGame } from "../src/Services/purchaseService";
import { getOwnedGames } from "../src/Services/libraryService";

import User from "../src/Models/userModel";
import Game from "../src/Models/gameModel";
import UserGame from "../src/Models/userGameModel";

let database;

const createTestUser = async (credits = 0, overrides = {}) => {
    const account = await register({
        username: "testuser",
        email: "test@test.com",
        password: "12345678",
        ...overrides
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

test("rejects buying a game when user does not have enough credits with status 400", async () => {
    const account = await createTestUser(100);
    const game = await createTestGame({ price: 150 });

    await expect(buyGame(account.id, game._id)).rejects.toMatchObject({
        message: "Insufficient credits to spend",
        status: 400
    });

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

test("two different users can buy the same game independently", async () => {
    const userA = await createTestUser(300, { username: "alice", email: "alice@test.com" });
    const userB = await createTestUser(200, { username: "bob", email: "bob@test.com" });
    const game = await createTestGame({ title: "Shared Hit", price: 150 });

    await buyGame(userA.id, game._id);
    await buyGame(userB.id, game._id);

    const updatedA = await getAuthenticatedUser(userA.id);
    const updatedB = await getAuthenticatedUser(userB.id);
    const gamesA = await getOwnedGames(userA.id);
    const gamesB = await getOwnedGames(userB.id);

    expect(updatedA.credits).toBe(150);
    expect(updatedB.credits).toBe(50);
    expect(gamesA).toHaveLength(1);
    expect(gamesB).toHaveLength(1);
});

test("rejects buying a game when user does not exist without creating ownership", async () => {
    const fakeUserId = new mongoose.Types.ObjectId();
    const game = await createTestGame({ price: 150 });

    await expect(buyGame(fakeUserId, game._id))
        .rejects.toThrow("Brugeren findes ikke længere");

    const ownershipRecords = await UserGame.find({ game_id: game._id });
    expect(ownershipRecords).toHaveLength(0);
});

test("user can refund a game bought within 14 days and get credits back", async () => {
    const account = await createTestUser(300);
    const game = await createTestGame({ title: "Refundable Game", price: 150 });

    await buyGame(account.id, game._id);
    await refundGame(account.id, game._id);

    const updatedUser = await getAuthenticatedUser(account.id);
    const ownedGames = await getOwnedGames(account.id);

    expect(updatedUser.credits).toBe(300);
    expect(ownedGames).toHaveLength(0);
});

test("rejects refund when purchase is older than 14 days", async () => {
    const account = await createTestUser(300);
    const game = await createTestGame({ title: "Old Purchase", price: 150 });

    await buyGame(account.id, game._id);

    const over14DaysAgo = new Date(Date.now() - (14 * 24 * 60 * 60 * 1000 + 1000));
    await UserGame.updateOne(
        { user_id: account.id, game_id: game._id },
        { $set: { purchasedAt: over14DaysAgo } }
    );

    await expect(refundGame(account.id, game._id)).rejects.toMatchObject({
        message: "Refunderingsperioden på 14 dage er overskredet",
        status: 400
    });

    const updatedUser = await getAuthenticatedUser(account.id);
    const ownedGames = await getOwnedGames(account.id);

    expect(updatedUser.credits).toBe(150);
    expect(ownedGames).toHaveLength(1);
});

test("rejects refund when user does not own the game", async () => {
    const account = await createTestUser(300);
    const game = await createTestGame({ title: "Not Owned", price: 150 });

    await expect(refundGame(account.id, game._id)).rejects.toMatchObject({
        message: "Spillet blev ikke fundet i dit bibliotek",
        status: 404
    });

    const updatedUser = await getAuthenticatedUser(account.id);
    expect(updatedUser.credits).toBe(300);
});
