import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const AppError = require('../src/utils/AppError');
const gameService = require('../src/Services/gameService');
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

const sampleGroupedGames = {
    RPG: [
        {
            id: validGameId,
            title: 'Cyber Odyssey',
            thumbnail: 'https://example.com/cyber.png',
            short_description: 'Et sci-fi rollespil.',
            genre: 'RPG',
            platform: 'PC',
            publisher: 'DAMP Publishing',
            developer: 'Nordic Studio',
            release_date: '2025-11-14',
            price: 150
        }
    ]
};

const sampleOwnedGames = [
    {
        id: validGameId,
        title: 'Cyber Odyssey',
        originalTitle: 'Cyber Odyssey',
        customTitle: null,
        thumbnail: 'https://example.com/cyber.png',
        genre: 'RPG',
        platform: 'PC',
        purchasedAt: '2026-11-25T10:00:00.000Z',
        playTimeMinutes: 45,
        lastPlayedAt: null
    }
];

describe('Store genre filtering & genres endpoints', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('GET /api/games/store trimmer og videresender genre-parameteren til gameService', async () => {
        const spy = vi.spyOn(gameService, 'getGamesGroupedByGenre')
            .mockResolvedValue(sampleGroupedGames);

        const response = await request(app)
            .get('/api/games/store')
            .query({ genre: '  RPG  ' });

        expect(response.status).toBe(200);
        expect(response.body).toEqual(sampleGroupedGames);
        expect(spy).toHaveBeenCalledWith(undefined, 'RPG');
    });

    it('GET /api/games/store trimmer og videresender både search og genre til gameService', async () => {
        const spy = vi.spyOn(gameService, 'getGamesGroupedByGenre')
            .mockResolvedValue(sampleGroupedGames);

        const response = await request(app)
            .get('/api/games/store')
            .query({ search: '  cyber  ', genre: '  RPG  ' });

        expect(response.status).toBe(200);
        expect(response.body).toEqual(sampleGroupedGames);
        expect(spy).toHaveBeenCalledWith('cyber', 'RPG');
    });

    it('GET /api/games/store tillader tom genre-streng', async () => {
        const spy = vi.spyOn(gameService, 'getGamesGroupedByGenre')
            .mockResolvedValue(sampleGroupedGames);

        const response = await request(app)
            .get('/api/games/store')
            .query({ genre: '' });

        expect(response.status).toBe(200);
        expect(spy).toHaveBeenCalledWith(undefined, '');
    });

    it('GET /api/games/store returnerer 400 når genre er længere end 100 tegn', async () => {
        const spy = vi.spyOn(gameService, 'getGamesGroupedByGenre');

        const response = await request(app)
            .get('/api/games/store')
            .query({ genre: 'a'.repeat(101) });

        expect(response.status).toBe(400);
        expect(response.body.error).toEqual(expect.any(String));
        expect(spy).not.toHaveBeenCalled();
    });

    it('GET /api/games/store/genres returnerer 200 med liste af genrer til dropdown', async () => {
        const spy = vi.spyOn(gameService, 'getAvailableGenres')
            .mockResolvedValue(['Action RPG', 'RPG', 'Shooter']);

        const response = await request(app).get('/api/games/store/genres');

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ genres: ['Action RPG', 'RPG', 'Shooter'] });
        expect(spy).toHaveBeenCalledOnce();
    });

    it('GET /api/games/genres returnerer 200 med liste af genrer til dropdown', async () => {
        const spy = vi.spyOn(gameService, 'getAvailableGenres')
            .mockResolvedValue(['RPG', 'Shooter']);

        const response = await request(app).get('/api/games/genres');

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ genres: ['RPG', 'Shooter'] });
        expect(spy).toHaveBeenCalledOnce();
    });
});

describe('Library genre filtering & genres endpoints', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('GET /api/profile/me/games returnerer 401 uden login-cookie', async () => {
        const response = await request(app)
            .get('/api/profile/me/games')
            .query({ genre: 'RPG' });

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ error: 'Login påkrævet' });
    });

    it('GET /api/profile/me/games trimmer og videresender genre til libraryService', async () => {
        const spy = vi.spyOn(libraryService, 'getOwnedGames')
            .mockResolvedValue(sampleOwnedGames);

        const response = await request(app)
            .get('/api/profile/me/games')
            .set('Cookie', createAuthCookie())
            .query({ genre: '  RPG  ' });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ games: sampleOwnedGames });
        expect(spy).toHaveBeenCalledWith(validUserId, undefined, 'RPG');
    });

    it('GET /api/profile/me/games trimmer og videresender både search og genre', async () => {
        const spy = vi.spyOn(libraryService, 'getOwnedGames')
            .mockResolvedValue(sampleOwnedGames);

        const response = await request(app)
            .get('/api/profile/me/games')
            .set('Cookie', createAuthCookie())
            .query({ search: '  cyber  ', genre: '  RPG  ' });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ games: sampleOwnedGames });
        expect(spy).toHaveBeenCalledWith(validUserId, 'cyber', 'RPG');
    });

    it('GET /api/profile/me/games tillader tom genre-streng', async () => {
        const spy = vi.spyOn(libraryService, 'getOwnedGames')
            .mockResolvedValue(sampleOwnedGames);

        const response = await request(app)
            .get('/api/profile/me/games')
            .set('Cookie', createAuthCookie())
            .query({ genre: '' });

        expect(response.status).toBe(200);
        expect(spy).toHaveBeenCalledWith(validUserId, undefined, '');
    });

    it('GET /api/profile/me/games returnerer 400 når genre er længere end 100 tegn', async () => {
        const spy = vi.spyOn(libraryService, 'getOwnedGames');

        const response = await request(app)
            .get('/api/profile/me/games')
            .set('Cookie', createAuthCookie())
            .query({ genre: 'a'.repeat(101) });

        expect(response.status).toBe(400);
        expect(response.body.error).toEqual(expect.any(String));
        expect(spy).not.toHaveBeenCalled();
    });

    it('GET /api/profile/me/games/genres returnerer 401 uden login-cookie', async () => {
        const response = await request(app)
            .get('/api/profile/me/games/genres');

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ error: 'Login påkrævet' });
    });

    it('GET /api/profile/me/games/genres returnerer 200 med brugerens bibliotek-genrer', async () => {
        const spy = vi.spyOn(libraryService, 'getOwnedGameGenres')
            .mockResolvedValue(['RPG', 'Shooter']);

        const response = await request(app)
            .get('/api/profile/me/games/genres')
            .set('Cookie', createAuthCookie());

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ genres: ['RPG', 'Shooter'] });
        expect(spy).toHaveBeenCalledWith(validUserId);
    });

    it('GET /api/profile/me/games/genres returnerer 404 når brugeren ikke findes', async () => {
        vi.spyOn(libraryService, 'getOwnedGameGenres')
            .mockRejectedValue(new AppError('Brugeren blev ikke fundet', 404));

        const response = await request(app)
            .get('/api/profile/me/games/genres')
            .set('Cookie', createAuthCookie());

        expect(response.status).toBe(404);
        expect(response.body).toEqual({ error: 'Brugeren blev ikke fundet' });
    });
});

describe('HTML views med genre-dropdown', () => {
    it('GET /store/ indeholder genre-dropdown for logget bruger', async () => {
        const response = await request(app)
            .get('/store/')
            .set('Cookie', createAuthCookie());

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toContain('text/html');
        expect(response.text).toContain('id="store-genre-select"');
        expect(response.text).toContain('Alle genrer');
    });

    it('GET /library/ indeholder genre-dropdown for logget bruger', async () => {
        const response = await request(app)
            .get('/library/')
            .set('Cookie', createAuthCookie());

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toContain('text/html');
        expect(response.text).toContain('id="library-genre-select"');
        expect(response.text).toContain('Alle genrer');
    });
});
