import { beforeAll, afterEach, afterAll, test, expect, vi } from "vitest";
import { register } from "../src/Services/accountService";
import { addCredits, spendCredits } from "../src/Services/creditService";

import mongoose from 'mongoose';
import { MongoMemoryServer } from "mongodb-memory-server";

import User from "../src/Models/userModel";

let database;

beforeAll(async () => {
    database = await MongoMemoryServer.create();
    await mongoose.connect(database.getUri());
});

afterEach(async () => {
    await User.deleteMany({});
    vi.restoreAllMocks(); })
afterAll(async () => {
    await mongoose.disconnect();
    await database.stop();
});

test("new account has 0 credits", async () => {
    const account = await register({username: "testuser", email: "test@test.com", password: "12345678"});
    const credits = Number(account.credits);
    expect(credits).toBe(0);
});


test("adding credits adds those credits to the user's data", async () => {
    const account = await register({username: "testuser", email: "test@test.com", password: "12345678"});
    const updatedAccount = await addCredits(account.id, 10);
    expect(updatedAccount.credits).toBe(10);
});

test("rejects adding negative credits", async () => {
    const account = await register({username: "testuser", email: "test@test.com", password: "12345678"});
    await expect(addCredits(account.id, -10))
        .rejects.toThrow("Credits must be a positive whole number");
});

test("spending credits deducts credits from the user's data", async () => {
    const account = await register({username: "testuser", email: "test@test.com", password: "12345678"});
    await addCredits(account.id, 10);
    const updatedAccount = await spendCredits(account.id, 5);
    expect(updatedAccount.credits).toBe(5);
});

test("rejects deducting negative credits", async () => {
    const account = await register({username: "testuser", email: "test@test.com", password: "12345678"});
    await addCredits(account.id, 10);
    await expect(spendCredits(account.id, -5))
        .rejects.toThrow("Cannot spend negative credits");
});

test("users cannot spend more credits than they have", async () => {
    const account = await register({username: "testuser", email: "test@test.com", password: "12345678"});
    await addCredits(account.id, 10);
    await expect(spendCredits(account.id, 20))
        .rejects.toThrow("Insufficient credits to spend");
});
