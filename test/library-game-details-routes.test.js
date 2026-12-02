import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const AppError = require('../src/utils/AppError');
const libraryService = require('../src/Services/libraryService');
const app = require('../src/app');

process.env.JWT_SECRET = 'test-secret-with-at-least-32-characters!';

const validUserId = '507f1f77bcf86cd799439011';
const validGameId = '507f1f77bcf86cd799439022';

const createAuthCookie = (userId = validUserId) => {
    const token = jwt.sign({}, process.env.JWT_SECRET, {
        algorithm: 'HS256',
        subject: userId,
        expiresIn: 60 * 60
    });
    return [`auth_token=${token}`];
};

const sampleGameDetails = {
    id: validGameId,
    title: 'Mit Nickname',
    originalTitle: 'Cyber Odyssey',
    customTitle: 'Mit Nickname',
    thumbnail: 'https://example.com/cyber.png',
    short_description: 'Et spændende sci-fi eventyr.',
    genre: 'RPG',
    platform: 'PC',
    publisher: 'DAMP Publishing',
    developer: 'Nordic Studio',
    release_date: '2025-11-14',
    price: 150,
    purchasedAt: '2026-11-25T10:00:00.000Z',
    playTimeMinutes: 95,
    lastPlayedAt: '2026-12-01T14:30:00.000Z'
};

describe('GET /api/profile/me/games/:gameId', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('returnerer 401 uden login-cookie', async () => {
        const response = await request(app)
            .get(`/api/profile/me/games/${validGameId}`);

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ error: 'Login påkrævet' });
    });

    it('returnerer 400 ved ugyldigt gameId', async () => {
        const response = await request(app)
            .get('/api/profile/me/games/ikke-et-gyldigt-id')
            .set('Cookie', createAuthCookie());

        expect(response.status).toBe(400);
        expect(response.body.error).toEqual(expect.any(String));
    });

    it('returnerer 200 med personlige spildetaljer for den loggede bruger', async () => {
        const spy = vi.spyOn(libraryService, 'getOwnedGameDetails')
            .mockResolvedValue(sampleGameDetails);

        const response = await request(app)
            .get(`/api/profile/me/games/${validGameId}`)
            .set('Cookie', createAuthCookie());

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ game: sampleGameDetails });
        expect(spy).toHaveBeenCalledWith(validUserId, validGameId);
    });

    it('returnerer 404 når spillet ikke findes i brugerens bibliotek', async () => {
        vi.spyOn(libraryService, 'getOwnedGameDetails')
            .mockRejectedValue(new AppError('Spillet blev ikke fundet i dit bibliotek', 404));

        const response = await request(app)
            .get(`/api/profile/me/games/${validGameId}`)
            .set('Cookie', createAuthCookie());

        expect(response.status).toBe(404);
        expect(response.body).toEqual({ error: 'Spillet blev ikke fundet i dit bibliotek' });
    });
});

describe('POST /api/profile/me/games/:gameId/play', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('returnerer 401 uden login-cookie', async () => {
        const response = await request(app)
            .post(`/api/profile/me/games/${validGameId}/play`);

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ error: 'Login påkrævet' });
    });

    it('returnerer 400 ved ugyldigt gameId', async () => {
        const response = await request(app)
            .post('/api/profile/me/games/ugyldigt-id/play')
            .set('Cookie', createAuthCookie());

        expect(response.status).toBe(400);
        expect(response.body.error).toEqual(expect.any(String));
    });

    it('returnerer 400 ved negativ spilletid i minutes', async () => {
        const response = await request(app)
            .post(`/api/profile/me/games/${validGameId}/play`)
            .set('Cookie', createAuthCookie())
            .send({ minutes: -5 });

        expect(response.status).toBe(400);
        expect(response.body.error).toEqual(expect.any(String));
    });

    it('opdaterer sidst spillet og returnerer 200 med opdaterede spildetaljer', async () => {
        const updatedDetails = {
            ...sampleGameDetails,
            lastPlayedAt: '2026-12-02T10:35:00.000Z'
        };
        const spy = vi.spyOn(libraryService, 'playOwnedGame')
            .mockResolvedValue(updatedDetails);

        const response = await request(app)
            .post(`/api/profile/me/games/${validGameId}/play`)
            .set('Cookie', createAuthCookie())
            .send({});

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ game: updatedDetails });
        expect(spy).toHaveBeenCalledWith(validUserId, validGameId, 0);
    });

    it('returnerer 404 når brugeren ikke ejer spillet', async () => {
        vi.spyOn(libraryService, 'playOwnedGame')
            .mockRejectedValue(new AppError('Spillet blev ikke fundet i dit bibliotek', 404));

        const response = await request(app)
            .post(`/api/profile/me/games/${validGameId}/play`)
            .set('Cookie', createAuthCookie());

        expect(response.status).toBe(404);
        expect(response.body).toEqual({ error: 'Spillet blev ikke fundet i dit bibliotek' });
    });
});

describe('PATCH /api/profile/me/games/:gameId', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('returnerer 400 ved ugyldigt gameId', async () => {
        const response = await request(app)
            .patch('/api/profile/me/games/ugyldigt-id')
            .set('Cookie', createAuthCookie())
            .send({ title: 'Nyt Navn' });

        expect(response.status).toBe(400);
        expect(response.body.error).toEqual(expect.any(String));
    });

    it('opdaterer nickname og returnerer 200 med opdateret spil', async () => {
        const updated = { ...sampleGameDetails, title: 'Nyt Nickname', customTitle: 'Nyt Nickname' };
        const spy = vi.spyOn(libraryService, 'updateOwnedGameTitle')
            .mockResolvedValue(updated);

        const response = await request(app)
            .patch(`/api/profile/me/games/${validGameId}`)
            .set('Cookie', createAuthCookie())
            .send({ title: 'Nyt Nickname' });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ game: updated });
        expect(spy).toHaveBeenCalledWith(validUserId, validGameId, 'Nyt Nickname');
    });
});

describe('GET /library/game/:id', () => {
    it('viderestiller til /login/ uden login-cookie', async () => {
        const response = await request(app)
            .get(`/library/game/${validGameId}`);

        expect(response.status).toBe(302);
        expect(response.headers.location).toBe('/login/');
    });

    it('returnerer 200 HTML-side med bibliotekets spildetaljer for logget bruger', async () => {
        const response = await request(app)
            .get(`/library/game/${validGameId}`)
            .set('Cookie', createAuthCookie());

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toContain('text/html');
        expect(response.text).toContain('id="game-title"');
        expect(response.text).toContain('id="game-image"');
        expect(response.text).toContain('id="game-genre"');
        expect(response.text).toContain('id="game-description"');
        expect(response.text).toContain('id="game-release-date"');
        expect(response.text).toContain('id="game-publisher"');
        expect(response.text).toContain('id="game-developer"');
        expect(response.text).toContain('id="game-playtime"');
        expect(response.text).toContain('id="game-purchased-at"');
        expect(response.text).toContain('id="game-last-played"');
        expect(response.text).toContain('id="nickname-form"');
        expect(response.text).toContain('id="refund-game-btn"');
        expect(response.text).toContain('id="play-game-btn"');
    });
});
