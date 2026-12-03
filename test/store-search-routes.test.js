import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Game = require('../src/Models/gameModel');
const gameService = require('../src/Services/gameService');
const gameRepository = require('../src/Repositories/gameRepository');
const escapeRegex = require('../src/utils/escapeRegex');
const app = require('../src/app');

const sampleGroupedGames = {
    RPG: [
        {
            id: '507f1f77bcf86cd799439022',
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

describe('GET /api/games/store', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('returnerer 200 med grupperede spil uden søgeparameter', async () => {
        const spy = vi.spyOn(gameService, 'getGamesGroupedByGenre')
            .mockResolvedValue(sampleGroupedGames);

        const response = await request(app).get('/api/games/store');

        expect(response.status).toBe(200);
        expect(response.body).toEqual(sampleGroupedGames);
        expect(spy).toHaveBeenCalledWith(undefined);
    });

    it('trimmer og videresender search-parameteren til gameService', async () => {
        const spy = vi.spyOn(gameService, 'getGamesGroupedByGenre')
            .mockResolvedValue(sampleGroupedGames);

        const response = await request(app)
            .get('/api/games/store')
            .query({ search: '  odyssey  ' });

        expect(response.status).toBe(200);
        expect(response.body).toEqual(sampleGroupedGames);
        expect(spy).toHaveBeenCalledWith('odyssey');
    });

    it('tillader tom søgestreng', async () => {
        const spy = vi.spyOn(gameService, 'getGamesGroupedByGenre')
            .mockResolvedValue(sampleGroupedGames);

        const response = await request(app)
            .get('/api/games/store')
            .query({ search: '' });

        expect(response.status).toBe(200);
        expect(spy).toHaveBeenCalledWith('');
    });

    it('returnerer 400 når søgeteksten er længere end 100 tegn', async () => {
        const spy = vi.spyOn(gameService, 'getGamesGroupedByGenre');

        const response = await request(app)
            .get('/api/games/store')
            .query({ search: 'a'.repeat(101) });

        expect(response.status).toBe(400);
        expect(response.body.error).toEqual(expect.any(String));
        expect(spy).not.toHaveBeenCalled();
    });
});

describe('gameService.getGamesGroupedByGenre', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('kalder gameRepository.findAll når search er tom eller kun mellemrum', async () => {
        const findAllSpy = vi.spyOn(gameRepository, 'findAll').mockResolvedValue([
            {
                _id: '507f1f77bcf86cd799439022',
                title: 'Cyber Odyssey',
                thumbnail: 'https://example.com/cyber.png',
                genre: 'RPG',
                price: 150
            }
        ]);
        const findSearchSpy = vi.spyOn(gameRepository, 'findByTitleSearch');

        const result = await gameService.getGamesGroupedByGenre('   ');

        expect(findAllSpy).toHaveBeenCalledOnce();
        expect(findSearchSpy).not.toHaveBeenCalled();
        expect(result.RPG).toHaveLength(1);
        expect(result.RPG[0].title).toBe('Cyber Odyssey');
    });

    it('kalder gameRepository.findByTitleSearch og grupperer matchende spil', async () => {
        const findSearchSpy = vi.spyOn(gameRepository, 'findByTitleSearch').mockResolvedValue([
            {
                _id: '507f1f77bcf86cd799439022',
                title: 'Cyber Odyssey',
                thumbnail: 'https://example.com/cyber.png',
                genre: 'RPG',
                price: 150
            }
        ]);

        const result = await gameService.getGamesGroupedByGenre('  Odyssey  ');

        expect(findSearchSpy).toHaveBeenCalledWith('Odyssey');
        expect(Object.keys(result)).toEqual(['RPG']);
        expect(result.RPG[0].id).toBe('507f1f77bcf86cd799439022');
    });

    it('returnerer tomt objekt når ingen spil matcher søgningen', async () => {
        vi.spyOn(gameRepository, 'findByTitleSearch').mockResolvedValue([]);

        const result = await gameService.getGamesGroupedByGenre('findes-ikke');

        expect(result).toEqual({});
    });
});

describe('gameRepository.findByTitleSearch & escapeRegex', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('søger med case-insensitive substring regex og escaper specialtegn', async () => {
        const findSpy = vi.spyOn(Game, 'find').mockResolvedValue([]);

        await gameRepository.findByTitleSearch('c++ (hd)');

        expect(findSpy).toHaveBeenCalledOnce();
        const query = findSpy.mock.calls[0][0];
        const regex = query.title.$regex;

        expect(regex).toBeInstanceOf(RegExp);
        expect(regex.flags).toBe('i');
        expect(regex.test('Super C++ (HD) Remastered')).toBe(true);
        expect(regex.test('Super Cxxx (HD)')).toBe(false);
    });

    it('escaper regex-specialtegn korrekt', () => {
        expect(escapeRegex('a.b*c?')).toBe('a\\.b\\*c\\?');
    });
});
