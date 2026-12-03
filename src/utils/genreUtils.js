const escapeRegex = require('./escapeRegex');

const createGenreRegex = (genre) => {
    return new RegExp(`^\\s*${escapeRegex(genre)}\\s*$`, 'i');
};

const normalizeGenreList = (genres) => {
    if (!Array.isArray(genres)) {
        return [];
    }

    const seen = new Map();
    for (const rawGenre of genres) {
        if (typeof rawGenre !== 'string') continue;
        const trimmed = rawGenre.trim();
        if (!trimmed) continue;

        const key = trimmed.toLowerCase();
        const existing = seen.get(key);
        if (!existing || trimmed < existing) {
            seen.set(key, trimmed);
        }
    }

    return Array.from(seen.values()).sort((a, b) =>
        a.localeCompare(b, 'da', { sensitivity: 'base' })
    );
};

module.exports = {
    createGenreRegex,
    normalizeGenreList
};
