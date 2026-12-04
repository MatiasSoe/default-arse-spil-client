import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const passwordHasher = require('../src/utils/passwordHasher');
const profileService = require('../src/Services/profileService');
const app = require('../src/app');

process.env.JWT_SECRET = 'test-secret-with-at-least-32-characters!';

const createAuthCookie = (userId = '507f1f77bcf86cd799439011') => {
    const token = jwt.sign({}, process.env.JWT_SECRET, {
        algorithm: 'HS256',
        subject: userId,
        expiresIn: 60 * 60
    });
    return `auth_token=${token}`;
};

describe('passwordHasher 72-byte limit', () => {
    it('hasher og verificerer et password på præcis 72 UTF-8 bytes', async () => {
        const password72Bytes = 'a'.repeat(72);
        const hash = await passwordHasher.hashPassword(password72Bytes);

        await expect(passwordHasher.comparePassword(password72Bytes, hash)).resolves.toBe(true);
        // Sikrer at ekstra tegn efter byte 72 ikke accepteres pga. bcrypt-trunkering
        await expect(passwordHasher.comparePassword(`${password72Bytes}ekstra`, hash)).resolves.toBe(false);
    });

    it('afviser hashPassword for passwords over 72 UTF-8 bytes', async () => {
        await expect(passwordHasher.hashPassword('a'.repeat(73)))
            .rejects.toMatchObject({ status: 400, message: 'Adgangskoden må højst fylde 72 bytes' });

        await expect(passwordHasher.hashPassword('æ'.repeat(37)))
            .rejects.toMatchObject({ status: 400, message: 'Adgangskoden må højst fylde 72 bytes' });
    });
});

describe('PATCH /api/profile/me password validation', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('tillader password på præcis 72 UTF-8 bytes uden at trimme mellemrum', async () => {
        const userId = '507f1f77bcf86cd799439011';
        const updatedProfile = { id: userId, username: 'Alice', imageUrl: '', description: '' };
        const updateSpy = vi.spyOn(profileService, 'UpdateProfile').mockResolvedValue(updatedProfile);
        const password72Bytes = ` ${'æ'.repeat(35)} `; // 1 + 70 + 1 = 72 bytes

        const response = await request(app)
            .patch('/api/profile/me')
            .set('Cookie', [createAuthCookie(userId)])
            .send({ password: password72Bytes });

        expect(response.status).toBe(200);
        expect(updateSpy).toHaveBeenCalledWith({ password: password72Bytes }, userId);
    });

    it('afviser password over 72 UTF-8 bytes (både ASCII og multi-byte)', async () => {
        const updateSpy = vi.spyOn(profileService, 'UpdateProfile');
        const cookie = createAuthCookie();

        const asciiTooLong = await request(app)
            .patch('/api/profile/me')
            .set('Cookie', [cookie])
            .send({ password: 'a'.repeat(73) });

        expect(asciiTooLong.status).toBe(400);
        expect(asciiTooLong.body.error).toBe('Adgangskoden må højst fylde 72 bytes');

        const utf8TooLong = await request(app)
            .patch('/api/profile/me')
            .set('Cookie', [cookie])
            .send({ password: 'æ'.repeat(37) });

        expect(utf8TooLong.status).toBe(400);
        expect(utf8TooLong.body.error).toBe('Adgangskoden må højst fylde 72 bytes');
        expect(updateSpy).not.toHaveBeenCalled();
    });
});
