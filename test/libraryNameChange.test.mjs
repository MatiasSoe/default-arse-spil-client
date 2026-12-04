import { beforeAll, afterEach, afterAll, test, expect } from 'vitest';
import { createRequire } from "node:module";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

const require = createRequire(import.meta.url);

const User = require("../src/Models/userModel");
const Game = require("../src/Models/gameModel");
const UserGame = require("../src/Models/userGameModel");
const { updateOwnedGameTitle, getOwnedGames } = require("../src/Services/libraryService");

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

async function setupOwnedGame() {
    const user = await User.create({
        username: "testuser",
        email: "test@test.com",
        password: "hashedpassword123"
    });

    const game = await Game.create({
        title: "Original Game Title",
        thumbnail: "https://example.com/img.png",
        genre: "RPG",
        price: a100
    });

    await UserGame.create({
        user_id: user._id,
        game_id: game._id
    });

    return { user, game };
}

test("bruger kan opdatere titlen på et spil i deres bibliotek", async () => {
    const { user, game } = await setupOwnedGame();

    const updatedGame = await updateOwnedGameTitle(user._id, game._id, "Meget god spil");

    expect(updatedGame.title).toBe("Meget god spil");

    const ownedGames = await getOwnedGames(user._id);
    expect(ownedGames[0].title).toBe("Meget god spil");
});

test("bruger kan ikke opdatere titel til at være tom", async () => {
    const { user, game } = await setupOwnedGame();

    await expect(updateOwnedGameTitle(user._id, game._id, "   "))
        .rejects.toThrow("Den nye titel må ikke være tom");
});

test("bruger kan ikke opdatere titel på spil de ikke ejer", async () => {
    const { user, game } = await setupOwnedGame();
    const fakeGameId = new mongoose.Types.ObjectId();

    await expect(updateOwnedGameTitle(user._id, fakeGameId, "bedste spil"))
        .rejects.toThrow("Spillet blev ikke fundet for denne bruger");
});
