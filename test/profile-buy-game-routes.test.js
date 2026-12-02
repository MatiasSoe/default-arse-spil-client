import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const AppError = require('../src/utils/AppError');
const purchaseService = require('../src/Services/purchaseService');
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

describe('POST /api/profile/me/games', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('returnerer 401 uden login-cookie', async () => {
        const buyGameSpy = vi.spyOn(purchaseService, 'buyGame');

        const response = await request(app)
            .post('/api/profile/me/games')
            .send({ gameId: validGameId });

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ error: 'Login påkrævet' });
        expect(buyGameSpy).not.toHaveBeenCalled();
    });

    it('returnerer 400 ved ugyldigt gameId', async () => {
        const buyGameSpy = vi.spyOn(purchaseService, 'buyGame');

        const response = await request(app)
            .post('/api/profile/me/games')
            .set('Cookie', createAuthCookie())
            .send({ gameId: 'ikke-et-gyldigt-id' });

        expect(response.status).toBe(400);
        expect(response.body.error).toEqual(expect.any(String));
        expect(buyGameSpy).not.toHaveBeenCalled();
    });

    it('køber et spil og returnerer 201 med purchase-data', async () => {
        const purchase = { credits: 50, gameId: validGameId };
        const buyGameSpy = vi.spyOn(purchaseService, 'buyGame').mockResolvedValue(purchase);

        const response = await request(app)
            .post('/api/profile/me/games')
            .set('Cookie', createAuthCookie())
            .send({ gameId: validGameId });

        expect(response.status).toBe(201);
        expect(response.body).toEqual({ purchase });
        expect(buyGameSpy).toHaveBeenCalledWith(validUserId, validGameId);
    });

    it('returnerer 404 når spillet ikke findes', async () => {
        vi.spyOn(purchaseService, 'buyGame')
            .mockRejectedValue(new AppError('Game not found', 404));

        const response = await request(app)
            .post('/api/profile/me/games')
            .set('Cookie', createAuthCookie())
            .send({ gameId: validGameId });

        expect(response.status).toBe(404);
        expect(response.body).toEqual({ error: 'Game not found' });
    });

    it('returnerer 409 når brugeren allerede ejer spillet', async () => {
        vi.spyOn(purchaseService, 'buyGame')
            .mockRejectedValue(new AppError('User already owns this game', 409));

        const response = await request(app)
            .post('/api/profile/me/games')
            .set('Cookie', createAuthCookie())
            .send({ gameId: validGameId });

        expect(response.status).toBe(409);
        expect(response.body).toEqual({ error: 'User already owns this game' });
    });

    it('videresender fejl ved for få credits', async () => {
        vi.spyOn(purchaseService, 'buyGame')
            .mockRejectedValue(new AppError('Insufficient credits to spend', 400));

        const response = await request(app)
            .post('/api/profile/me/games')
            .set('Cookie', createAuthCookie())
            .send({ gameId: validGameId });

        expect(response.status).toBe(400);
        expect(response.body).toEqual({ error: 'Insufficient credits to spend' });
    });
});

describe('POST /api/profile/me/games/:gameId/refund', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('returnerer 401 uden login-cookie', async () => {
        const refundGameSpy = vi.spyOn(purchaseService, 'refundGame');

        const response = await request(app)
            .post(`/api/profile/me/games/${validGameId}/refund`);

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ error: 'Login påkrævet' });
        expect(refundGameSpy).not.toHaveBeenCalled();
    });

    it('returnerer 400 ved ugyldigt gameId', async () => {
        const refundGameSpy = vi.spyOn(purchaseService, 'refundGame');

        const response = await request(app)
            .post('/api/profile/me/games/ikke-et-gyldigt-id/refund')
            .set('Cookie', createAuthCookie());

        expect(response.status).toBe(400);
        expect(response.body.error).toEqual(expect.any(String));
        expect(refundGameSpy).not.toHaveBeenCalled();
    });

    it('refunderer et spil og returnerer 200 med refund-data', async () => {
        const refund = { credits: 200, gameId: validGameId };
        const refundGameSpy = vi.spyOn(purchaseService, 'refundGame').mockResolvedValue(refund);

        const response = await request(app)
            .post(`/api/profile/me/games/${validGameId}/refund`)
            .set('Cookie', createAuthCookie());

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ refund });
        expect(refundGameSpy).toHaveBeenCalledWith(validUserId, validGameId);
    });

    it('returnerer 404 når spillet ikke er i brugerens bibliotek', async () => {
        vi.spyOn(purchaseService, 'refundGame')
            .mockRejectedValue(new AppError('Spillet blev ikke fundet i dit bibliotek', 404));

        const response = await request(app)
            .post(`/api/profile/me/games/${validGameId}/refund`)
            .set('Cookie', createAuthCookie());

        expect(response.status).toBe(404);
        expect(response.body).toEqual({ error: 'Spillet blev ikke fundet i dit bibliotek' });
    });

    it('returnerer 400 når refundering er ældre end 14 dage', async () => {
        vi.spyOn(purchaseService, 'refundGame')
            .mockRejectedValue(new AppError('Refunderingsperioden på 14 dage er overskredet', 400));

        const response = await request(app)
            .post(`/api/profile/me/games/${validGameId}/refund`)
            .set('Cookie', createAuthCookie());

        expect(response.status).toBe(400);
        expect(response.body).toEqual({ error: 'Refunderingsperioden på 14 dage er overskredet' });
    });
});
