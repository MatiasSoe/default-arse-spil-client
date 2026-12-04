import {beforeAll, afterEach, afterAll, test, expect, vi} from "vitest";

import request from "supertest";
import mongoose from "mongoose";
import {MongoMemoryServer} from "mongodb-memory-server";
import jwt from "jsonwebtoken";

import UserGame from "../src/Models/userGameModel.js";
import User from "../src/Models/userModel.js";
import Game from "../src/Models/gameModel.js";

import app from "../src/app.js";

let database;

process.env.JWT_SECRET = "test-secret-with-at-least-32-characters!";

const createAuthCookie = (userId) => {
    const token = jwt.sign({}, process.env.JWT_SECRET, {
        algorithm: "HS256",
        subject: userId.toString(),
        expiresIn: 60 * 60
    });
    return [`auth_token=${token}`];
};

const createUserAndGame = async () => {
    const user = await User.create({
        username: "testuser",
        email: "test@test.com",
        password: "hashedpassword123"
    });

    const game = await Game.create({
        title: "Test Game",
        thumbnail: "https://example.com/game.png",
        genre: "Action",
        price: 100
    });

    return {user, game};
};

beforeAll(async () => {
    database = await MongoMemoryServer.create();
    await mongoose.connect(database.getUri());
});

afterEach(async () => {
    await UserGame.deleteMany({});
    await User.deleteMany({});
    await Game.deleteMany({});
    vi.restoreAllMocks();
});

afterAll(async () => {
    await mongoose.disconnect();
    await database.stop();
});


test("PATCH /api/profile/me/games/favorite/add/:gameId tilføjer favoritstatus for et spil i brugerens bibliotek", async () => {
    const {user, game} = await createUserAndGame();
    await UserGame.create({
        user_id: user._id,
        game_id: game._id,
        isFavorite: false
    });

    const response = await request(app)
        .patch(`/api/profile/me/games/favorite/add/${game._id}`)
        .set("Cookie", createAuthCookie(user._id));

    expect(response.status).toBe(200);
    const userGame = await UserGame.findOne({user_id: user._id, game_id: game._id});
    expect(userGame.isFavorite).toBe(true);
});

test("PATCH /api/profile/me/games/favorite/remove/:gameId fjerner favoritstatus for et spil i brugerens bibliotek", async () => {
    const {user, game} = await createUserAndGame();
    await UserGame.create({
        user_id: user._id,
        game_id: game._id,
        isFavorite: true
    });

    const response = await request(app)
        .patch(`/api/profile/me/games/favorite/remove/${game._id}`)
        .set("Cookie", createAuthCookie(user._id));

    expect(response.status).toBe(200);
    const userGame = await UserGame.findOne({user_id: user._id, game_id: game._id});
    expect(userGame.isFavorite).toBe(false);
});


test("PATCH /api/profile/me/games/favorite/add/:gameId returnerer 404 hvis spillet ikke findes i brugerens bibliotek", async () => {
    const {user, game} = await createUserAndGame();

    const response = await request(app)
        .patch(`/api/profile/me/games/favorite/add/${game._id}`)
        .set("Cookie", createAuthCookie(user._id));

    expect(response.status).toBe(404);
    expect(response.body).toEqual({error: "Spillet blev ikke fundet i dit bibliotek"});
});

test("PATCH /api/profile/me/games/favorite/remove/:gameId returnerer 404 hvis spillet ikke findes i brugerens bibliotek", async () => {
    const {user, game} = await createUserAndGame();

    const response = await request(app)
        .patch(`/api/profile/me/games/favorite/remove/${game._id}`)
        .set("Cookie", createAuthCookie(user._id));

    expect(response.status).toBe(404);
    expect(response.body).toEqual({error: "Spillet blev ikke fundet i dit bibliotek"});
});




test("PATCH /api/profile/me/games/favorite/add/:gameId returnerer 400 hvis spillet allerede er favorit i brugerens bibliotek", async () => {
    const {user, game} = await createUserAndGame();
    await UserGame.create({
        user_id: user._id,
        game_id: game._id,
        isFavorite: true
    });

    const response = await request(app)
        .patch(`/api/profile/me/games/favorite/add/${game._id}`)
        .set("Cookie", createAuthCookie(user._id));

    expect(response.status).toBe(400);
    expect(response.body).toEqual({error: "Spillet er allerede favorit i dit bibliotek"});
});

test("PATCH /api/profile/me/games/favorite/remove/:gameId returnerer 400 hvis spillet ikke er favorit i brugerens bibliotek", async () => {
    const {user, game} = await createUserAndGame();
    await UserGame.create({
        user_id: user._id,
        game_id: game._id,
        isFavorite: false
    });

    const response = await request(app)
        .patch(`/api/profile/me/games/favorite/remove/${game._id}`)
        .set("Cookie", createAuthCookie(user._id));

    expect(response.status).toBe(400);
    expect(response.body).toEqual({error: "Spillet er ikke favorit i dit bibliotek"});
});
