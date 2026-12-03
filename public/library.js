document.addEventListener('DOMContentLoaded', () => {
    const searchForm = document.getElementById('library-search-form');
    const searchInput = document.getElementById('library-search-input');
    const genreSelect = document.getElementById('library-genre-select');
    const clearBtn = document.getElementById('library-search-clear');
    const countBadge = document.getElementById('library-count');
    const statusEl = document.getElementById('library-status');
    const gridEl = document.getElementById('library-grid');
    const emptyStateEl = document.getElementById('library-empty');
    const emptyTitleEl = document.getElementById('library-empty-title');
    const emptyTextEl = document.getElementById('library-empty-text');
    const storeLinkEl = document.getElementById('library-store-link');
    const resetBtnEl = document.getElementById('library-reset-btn');

    let debounceTimer = null;
    let activeController = null;

    const setStatus = (message, isError = false) => {
        statusEl.textContent = message;
        statusEl.className = 'library-status';
        if (isError) {
            statusEl.classList.add('status-error');
        }
    };

    const getSelectedGenre = () => (genreSelect ? genreSelect.value.trim() : '');

    const updateClearButton = () => {
        if (searchInput.value.trim().length > 0 || getSelectedGenre().length > 0) {
            clearBtn.classList.remove('hidden');
        } else {
            clearBtn.classList.add('hidden');
        }
    };

    const populateGenreDropdown = (genres) => {
        if (!genreSelect) return;
        const previousValue = genreSelect.value;

        genreSelect.innerHTML = '';
        const defaultOption = document.createElement('option');
        defaultOption.value = '';
        defaultOption.textContent = 'Alle genrer';
        genreSelect.appendChild(defaultOption);

        for (const genre of genres) {
            const option = document.createElement('option');
            option.value = genre;
            option.textContent = genre;
            genreSelect.appendChild(option);
        }

        if (previousValue && genres.includes(previousValue)) {
            genreSelect.value = previousValue;
        }
    };

    const loadLibraryGenres = async () => {
        if (!genreSelect) return;
        try {
            const response = await fetch('/api/profile/me/games/genres');
            if (response.status === 401) {
                window.location.href = '/login/';
                return;
            }
            if (!response.ok) return;
            const data = await response.json();
            const genres = Array.isArray(data.genres) ? data.genres : [];
            populateGenreDropdown(genres);
        } catch (error) {
            console.error('Fejl ved hentning af genrer til biblioteket:', error);
        }
    };

    const createGameCard = (game) => {
        const card = document.createElement('article');
        card.className = 'game-card';
        card.dataset.gameId = game.id ? String(game.id) : '';

        const cover = document.createElement('div');
        cover.className = 'game-cover';
        if (game.thumbnail) {
            cover.style.backgroundImage = `url("${encodeURI(game.thumbnail)}")`;
        }

        const overlay = document.createElement('div');
        overlay.className = 'cover-overlay';

        const playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.className = 'btn btn-primary play-button';
        playBtn.textContent = 'Spil';
        if (game.id !== undefined && game.id !== null) {
            playBtn.dataset.gameId = String(game.id);
        }
        playBtn.dataset.title = game.title || 'spil';

        const infoBtn = document.createElement('button');
        infoBtn.type = 'button';
        infoBtn.className = 'btn btn-secondary info-button';
        infoBtn.textContent = 'Detaljer';
        if (game.id !== undefined && game.id !== null) {
            infoBtn.dataset.gameId = String(game.id);
        }

        overlay.appendChild(playBtn);
        overlay.appendChild(infoBtn);
        cover.appendChild(overlay);

        const info = document.createElement('div');
        info.className = 'game-info';

        const title = document.createElement('div');
        title.className = 'game-title';
        title.textContent = game.title || 'Ukendt spil';
        title.title = game.title || '';

        const meta = document.createElement('div');
        meta.className = 'game-meta';
        const metaParts = [game.genre, game.platform].filter(Boolean);
        meta.textContent = metaParts.join(' • ');

        info.appendChild(title);
        info.appendChild(meta);

        card.appendChild(cover);
        card.appendChild(info);

        return card;
    };

    const playGame = async (gameId, button, gameTitle) => {
        button.disabled = true;
        setStatus(`Starter "${gameTitle}"...`);

        try {
            const response = await fetch(`/api/profile/me/games/${encodeURIComponent(gameId)}/play`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({})
            });

            if (response.status === 401) {
                window.location.href = '/login/';
                return;
            }

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Kunne ikke starte spillet');
            }

            setStatus(`Starter "${gameTitle}"...`);
        } catch (error) {
            console.error('Fejl ved start af spil:', error);
            setStatus(error.message || 'Kunne ikke starte spillet lige nu.', true);
        } finally {
            button.disabled = false;
        }
    };

    const renderGames = (games, searchQuery, selectedGenre) => {
        gridEl.innerHTML = '';

        const countText = games.length === 1 ? '1 spil' : `${games.length} spil`;
        countBadge.textContent = countText;

        if (games.length === 0) {
            gridEl.classList.add('hidden');
            emptyStateEl.classList.remove('hidden');
            setStatus('');

            if (searchQuery && selectedGenre) {
                emptyTitleEl.textContent = `Ingen spil matcher "${searchQuery}" i genren "${selectedGenre}"`;
                emptyTextEl.textContent = 'Prøv et andet søgeord eller vælg en anden genre.';
                storeLinkEl.classList.add('hidden');
                resetBtnEl.classList.remove('hidden');
            } else if (searchQuery) {
                emptyTitleEl.textContent = `Ingen spil matcher "${searchQuery}"`;
                emptyTextEl.textContent = 'Søgningen finder spil, hvis titel eller nickname starter med din søgetekst. Prøv et andet søgeord.';
                storeLinkEl.classList.add('hidden');
                resetBtnEl.classList.remove('hidden');
            } else if (selectedGenre) {
                emptyTitleEl.textContent = `Ingen spil i genren "${selectedGenre}"`;
                emptyTextEl.textContent = 'Du ejer ingen spil i denne genre lige nu.';
                storeLinkEl.classList.add('hidden');
                resetBtnEl.classList.remove('hidden');
            } else {
                emptyTitleEl.textContent = 'Dit bibliotek er tomt';
                emptyTextEl.textContent = 'Køb dine første spil i Game-Store, så dukker de op her.';
                storeLinkEl.classList.remove('hidden');
                resetBtnEl.classList.add('hidden');
            }
            return;
        }

        emptyStateEl.classList.add('hidden');
        gridEl.classList.remove('hidden');

        const fragment = document.createDocumentFragment();
        for (const game of games) {
            fragment.appendChild(createGameCard(game));
        }
        gridEl.appendChild(fragment);

        if (searchQuery && selectedGenre) {
            setStatus(`Viser ${countText} for "${searchQuery}" i genren "${selectedGenre}"`);
        } else if (searchQuery) {
            setStatus(`Viser ${countText} for "${searchQuery}"`);
        } else if (selectedGenre) {
            setStatus(`Viser ${countText} i genren "${selectedGenre}"`);
        } else {
            setStatus('');
        }
    };

    const loadLibraryGames = async (searchQuery = '', genre = '') => {
        if (activeController) {
            activeController.abort();
        }
        activeController = new AbortController();

        const trimmedSearch = searchQuery.trim();
        const trimmedGenre = genre.trim();
        const params = new URLSearchParams();
        if (trimmedSearch) {
            params.set('search', trimmedSearch);
        }
        if (trimmedGenre) {
            params.set('genre', trimmedGenre);
        }

        const queryString = params.toString();
        const url = queryString
            ? `/api/profile/me/games?${queryString}`
            : '/api/profile/me/games';

        setStatus('Indlæser dit bibliotek...');

        try {
            const response = await fetch(url, { signal: activeController.signal });

            if (response.status === 401) {
                window.location.href = '/login/';
                return;
            }

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Kunne ikke hente dit spilbibliotek');
            }

            const games = Array.isArray(data.games) ? data.games : [];
            renderGames(games, trimmedSearch, trimmedGenre);
        } catch (error) {
            if (error.name === 'AbortError') return;
            console.error('Fejl ved indlæsning af bibliotek:', error);
            countBadge.textContent = '';
            gridEl.innerHTML = '';
            emptyStateEl.classList.add('hidden');
            setStatus(error.message || 'Kunne ikke indlæse dit bibliotek lige nu.', true);
        }
    };

    searchForm.addEventListener('submit', (event) => {
        event.preventDefault();
        clearTimeout(debounceTimer);
        updateClearButton();
        void loadLibraryGames(searchInput.value, getSelectedGenre());
    });

    searchInput.addEventListener('input', () => {
        updateClearButton();
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            void loadLibraryGames(searchInput.value, getSelectedGenre());
        }, 250);
    });

    if (genreSelect) {
        genreSelect.addEventListener('change', () => {
            clearTimeout(debounceTimer);
            updateClearButton();
            void loadLibraryGames(searchInput.value, getSelectedGenre());
        });
    }

    const resetFilters = () => {
        clearTimeout(debounceTimer);
        searchInput.value = '';
        if (genreSelect) {
            genreSelect.value = '';
        }
        updateClearButton();
        void loadLibraryGames('', '');
        searchInput.focus();
    };

    clearBtn.addEventListener('click', resetFilters);
    resetBtnEl.addEventListener('click', resetFilters);

    gridEl.addEventListener('click', (event) => {
        const playBtn = event.target.closest('.play-button');
        if (playBtn) {
            const gameTitle = playBtn.dataset.title || 'spil';
            if (playBtn.dataset.gameId) {
                void playGame(playBtn.dataset.gameId, playBtn, gameTitle);
            } else {
                setStatus(`Starter "${gameTitle}"...`);
            }
            return;
        }

        const infoBtn = event.target.closest('.info-button');
        if (infoBtn && infoBtn.dataset.gameId) {
            window.location.href = `/library/game/${encodeURIComponent(infoBtn.dataset.gameId)}`;
            return;
        }

        const card = event.target.closest('.game-card');
        if (card && card.dataset.gameId) {
            window.location.href = `/library/game/${encodeURIComponent(card.dataset.gameId)}`;
        }
    });

    updateClearButton();
    void loadLibraryGenres();
    void loadLibraryGames('', '');
});
