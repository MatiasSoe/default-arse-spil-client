import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const AppError = require('../src/utils/AppError');
const accountService = require('../src/Services/accountService');
const app = require('../src/app');

process.env.JWT_SECRET = 'test-secret-with-at-least-32-characters!';

describe('account routes', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('POST /api/account/register opretter en bruger', async () => {
        const safeUser = { id: '507f1f77bcf86cd799439011', username: 'Alice', email: 'alice@example.com' };
        const registerSpy = vi.spyOn(accountService, 'register').mockResolvedValue(safeUser);

        const response = await request(app)
            .post('/api/account/register')
            .send({
                username: '  Alice  ',
                email: '  ALICE@example.com ',
                password: 'Supersikker123'
            });

        expect(response.status).toBe(201);
        expect(response.body).toEqual({
            message: 'Bruger oprettet',
            user: safeUser
        });
        expect(registerSpy).toHaveBeenCalledWith({
            username: 'Alice',
            email: 'ALICE@example.com',
            password: 'Supersikker123'
        });
    });

    it('POST /api/account/register returnerer 400 ved ugyldig input', async () => {
        const registerSpy = vi.spyOn(accountService, 'register');

        const response = await request(app)
            .post('/api/account/register')
            .send({
                username: 'ab',
                email: 'ikke-en-email',
                password: '123'
            });

        expect(response.status).toBe(400);
        expect(response.body.error).toEqual(expect.any(String));
        expect(registerSpy).not.toHaveBeenCalled();
    });

    it('POST /api/account/register tillader password på præcis 72 UTF-8 bytes', async () => {
        const safeUser = { id: '507f1f77bcf86cd799439011', username: 'Alice', email: 'alice@example.com' };
        const registerSpy = vi.spyOn(accountService, 'register').mockResolvedValue(safeUser);
        const password72Bytes = 'æ'.repeat(36);

        const response = await request(app)
            .post('/api/account/register')
            .send({
                username: 'Alice',
                email: 'alice@example.com',
                password: password72Bytes
            });

        expect(response.status).toBe(201);
        expect(registerSpy).toHaveBeenCalledWith({
            username: 'Alice',
            email: 'alice@example.com',
            password: password72Bytes
        });
    });

    it('POST /api/account/register afviser password over 72 UTF-8 bytes', async () => {
        const registerSpy = vi.spyOn(accountService, 'register');

        const asciiTooLong = await request(app)
            .post('/api/account/register')
            .send({
                username: 'Alice',
                email: 'alice@example.com',
                password: 'a'.repeat(73)
            });

        expect(asciiTooLong.status).toBe(400);
        expect(asciiTooLong.body.error).toBe('Adgangskoden må højst fylde 72 bytes');

        const utf8TooLong = await request(app)
            .post('/api/account/register')
            .send({
                username: 'Alice',
                email: 'alice@example.com',
                password: 'æ'.repeat(37)
            });

        expect(utf8TooLong.status).toBe(400);
        expect(utf8TooLong.body.error).toBe('Adgangskoden må højst fylde 72 bytes');
        expect(registerSpy).not.toHaveBeenCalled();
    });

    it('POST /api/account/register returnerer 409 ved duplicate email', async () => {
        vi.spyOn(accountService, 'register')
            .mockRejectedValue(new AppError('Der findes allerede en bruger med denne email', 409));

        const response = await request(app)
            .post('/api/account/register')
            .send({
                username: 'Alice',
                email: 'alice@example.com',
                password: 'Supersikker123'
            });

        expect(response.status).toBe(409);
        expect(response.body).toEqual({ error: 'Der findes allerede en bruger med denne email' });
    });

    it('POST /api/account/login returnerer bruger og auth-cookie', async () => {
        const safeUser = { id: '507f1f77bcf86cd799439011', username: 'Alice', email: 'alice@example.com' };
        vi.spyOn(accountService, 'login').mockResolvedValue({ user: safeUser, token: 'test-token' });

        const response = await request(app)
            .post('/api/account/login')
            .send({
                email: 'alice@example.com',
                password: 'Supersikker123'
            });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            message: 'Login gennemført',
            user: safeUser
        });
        expect(response.headers['set-cookie']).toEqual(
            expect.arrayContaining([expect.stringContaining('auth_token=test-token')])
        );
    });

    it('POST /api/account/login returnerer 400 ved ugyldig input', async () => {
        const loginSpy = vi.spyOn(accountService, 'login');

        const response = await request(app)
            .post('/api/account/login')
            .send({
                email: 'ikke-email',
                password: ''
            });

        expect(response.status).toBe(400);
        expect(response.body.error).toEqual(expect.any(String));
        expect(loginSpy).not.toHaveBeenCalled();
    });

    it('POST /api/account/login returnerer 401 ved ugyldige credentials', async () => {
        vi.spyOn(accountService, 'login')
            .mockRejectedValue(new AppError('Ugyldig email eller adgangskode', 401));

        const response = await request(app)
            .post('/api/account/login')
            .send({
                email: 'alice@example.com',
                password: 'forkertkode'
            });

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ error: 'Ugyldig email eller adgangskode' });
    });

    it('POST /api/account/logout rydder auth-cookie', async () => {
        const response = await request(app)
            .post('/api/account/logout')
            .send();

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ message: 'Logget ud' });
        expect(response.headers['set-cookie']).toEqual(
            expect.arrayContaining([expect.stringContaining('auth_token=;')])
        );
    });

    it('GET /api/account/me returnerer 401 uden login-cookie', async () => {
        const currentUserSpy = vi.spyOn(accountService, 'getAuthenticatedUser');

        const response = await request(app)
            .get('/api/account/me')
            .send();

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ error: 'Login påkrævet' });
        expect(currentUserSpy).not.toHaveBeenCalled();
    });

    it('GET /api/account/me returnerer nuværende bruger med gyldig cookie', async () => {
        const userId = '507f1f77bcf86cd799439011';
        const token = jwt.sign({}, process.env.JWT_SECRET, {
            algorithm: 'HS256',
            subject: userId,
            expiresIn: 60 * 60
        });
        const safeUser = { id: userId, username: 'Alice', email: 'alice@example.com' };
        const currentUserSpy = vi.spyOn(accountService, 'getAuthenticatedUser').mockResolvedValue(safeUser);

        const response = await request(app)
            .get('/api/account/me')
            .set('Cookie', [`auth_token=${token}`])
            .send();

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ user: safeUser });
        expect(currentUserSpy).toHaveBeenCalledWith(userId);
    });
});
