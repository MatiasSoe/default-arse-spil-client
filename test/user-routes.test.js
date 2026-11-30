import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const userService = require('../src/Services/userService');
const app = require('../src/app');

const validId = '507f1f77bcf86cd799439011';
const validUserPayload = {
    username: 'Alice',
    email: 'alice@example.com',
    password: 'Supersikker123'
};

describe('user routes', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        userService.UpdateUser = vi.fn();
    });

    it('GET /api/users returnerer alle brugere', async () => {
        const users = [{ id: validId, username: 'Alice', email: 'alice@example.com' }];
        vi.spyOn(userService, 'GetAllUsers').mockResolvedValue(users);

        const response = await request(app)
            .get('/api/users')
            .send();

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ data: users });
    });

    it('GET /api/users/:id returnerer bruger ved gyldigt id', async () => {
        const user = { id: validId, username: 'Alice', email: 'alice@example.com' };
        vi.spyOn(userService, 'GetUserById').mockResolvedValue(user);

        const response = await request(app)
            .get(`/api/users/${validId}`)
            .send();

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ user });
    });

    it('GET /api/users/:id returnerer 400 ved ugyldigt id-format', async () => {
        const getUserByIdSpy = vi.spyOn(userService, 'GetUserById');

        const response = await request(app)
            .get('/api/users/ikke-et-id')
            .send();

        expect(response.status).toBe(400);
        expect(response.body).toEqual({ error: 'Ugyldigt ID' });
        expect(getUserByIdSpy).not.toHaveBeenCalled();
    });

    it('PUT /api/users/:id opdaterer bruger med gyldigt input', async () => {
        const updatedUser = { id: validId, username: 'Alice2', email: 'alice2@example.com' };
        userService.UpdateUser.mockResolvedValue(updatedUser);

        const response = await request(app)
            .put(`/api/users/${validId}`)
            .send({
                username: 'Alice2',
                email: 'alice2@example.com',
                password: 'NyKode123'
            });

        expect(response.status).toBe(201);
        expect(response.body).toEqual({ updateUser: updatedUser });
        expect(userService.UpdateUser).toHaveBeenCalledWith(
            {
                username: 'Alice2',
                email: 'alice2@example.com',
                password: 'NyKode123'
            },
            validId
        );
    });

    it('PUT /api/users/:id returnerer 400 ved ugyldig body', async () => {
        const updateUserSpy = userService.UpdateUser;

        const response = await request(app)
            .put(`/api/users/${validId}`)
            .send({
                username: 'Alice2',
                email: 'ikke-email'
            });

        expect(response.status).toBe(400);
        expect(response.body.error).toEqual(expect.any(String));
        expect(updateUserSpy).not.toHaveBeenCalled();
    });

    it('PUT /api/users/:id returnerer 404 når bruger ikke findes', async () => {
        userService.UpdateUser.mockRejectedValue(new Error('Karakteren blev ikke opdateret'));

        const response = await request(app)
            .put(`/api/users/${validId}`)
            .send(validUserPayload);

        expect(response.status).toBe(404);
        expect(response.body).toEqual({ error: 'Karakteren blev ikke opdateret' });
    });

    it('DELETE /api/users/:id sletter bruger med gyldigt id og body', async () => {
        const deleteUserSpy = vi.spyOn(userService, 'DeleteUser').mockResolvedValue(null);

        const response = await request(app)
            .delete(`/api/users/${validId}`)
            .send(validUserPayload);

        expect(response.status).toBe(204);
        expect(response.body).toEqual({});
        expect(deleteUserSpy).toHaveBeenCalledWith(validId);
    });

    it('DELETE /api/users/:id returnerer 400 ved ugyldigt id-format', async () => {
        const deleteUserSpy = vi.spyOn(userService, 'DeleteUser');

        const response = await request(app)
            .delete('/api/users/ikke-et-id')
            .send(validUserPayload);

        expect(response.status).toBe(400);
        expect(response.body).toEqual({ error: 'Ugyldigt ID' });
        expect(deleteUserSpy).not.toHaveBeenCalled();
    });

    it('DELETE /api/users/:id returnerer 400 ved ugyldig body', async () => {
        const deleteUserSpy = vi.spyOn(userService, 'DeleteUser');

        const response = await request(app)
            .delete(`/api/users/${validId}`)
            .send({
                username: '',
                email: 'alice@example.com',
                password: '123'
            });

        expect(response.status).toBe(400);
        expect(response.body.error).toEqual(expect.any(String));
        expect(deleteUserSpy).not.toHaveBeenCalled();
    });

    it('DELETE /api/users/:id returnerer 404 når bruger ikke findes', async () => {
        vi.spyOn(userService, 'DeleteUser').mockRejectedValue(new Error('Karakteren blev ikke fundet'));

        const response = await request(app)
            .delete(`/api/users/${validId}`)
            .send(validUserPayload);

        expect(response.status).toBe(404);
        expect(response.body).toEqual({ error: 'Karakteren blev ikke fundet' });
    });
});
