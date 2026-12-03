document.addEventListener('DOMContentLoaded', () => {
    const searchForm = document.getElementById('store-search-form');
    const searchInput = document.getElementById('store-search-input');
    const genreSelect = document.getElementById('store-genre-select');
    const clearBtn = document.getElementById('store-search-clear');
    const countBadge = document.getElementById('store-count');
    const statusEl = document.getElementById('store-status');
    const categoriesEl = document.getElementById('store-categories');
    const emptyStateEl = document.getElementById('store-empty');
    const emptyTitleEl = document.getElementById('store-empty-title');
    const emptyTextEl = document.getElementById('store-empty-text');
    const resetBtnEl = document.getElementById('store-reset-btn');

    let debounceTimer = null;
    let activeController = null;
    let ownedGameIds = new Set();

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

    const loadStoreGenres = async () => {
        if (!genreSelect) return;
        try {
            const response = await fetch('/api/games/store/genres');
            if (!response.ok) return;
            const data = await response.json();
            const genres = Array.isArray(data.genres) ? data.genres : [];
            populateGenreDropdown(genres);
        } catch (error) {
            console.error('Fejl ved hentning af genrer til Game-Store:', error);
        }
    };

    const fetchOwnedGameIds = async () => {
        try {
            const response = await fetch('/api/profile/me/games');
            if (!response.ok) return new Set();
            const data = await response.json();
            const games = Array.isArray(data.games) ? data.games : [];
            return new Set(games.map((game) => game.id));
        } catch {
            return new Set();
        }
    };

    const ownedGamesPromise = fetchOwnedGameIds().then((ids) => {
        ownedGameIds = ids;
        return ids;
    });

    const buyGame = async (gameId, button) => {
        button.disabled = true;
        button.textContent = 'Køber...';

        try {
            const response = await fetch('/api/profile/me/games', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ gameId })
            });

            if (response.status === 401) {
                window.location.href = '/login/';
                return;
            }

            const data = await response.json();

            if (!response.ok) {
                if (response.status === 409) {
                    ownedGameIds.add(gameId);
                    button.textContent = 'Ejet';
                    alert(data.error || 'Du ejer allerede dette spil');
                    return;
                }
                throw new Error(data.error || 'Kunne ikke købe spillet');
            }

            ownedGameIds.add(gameId);
            button.textContent = 'Ejet';
            alert(`Spil købt! Du har nu ${data.purchase.credits} credits tilbage.`);

            // Update the credits display in the UI
            document.dispatchEvent(new CustomEvent('credits-updated', {
                detail: { credits: data.purchase.credits }
            }));
        } catch (error) {
            console.error('Fejl ved køb af spil:', error);
            alert(error.message || 'Kunne ikke købe spillet');
            button.disabled = false;
            button.textContent = 'Køb';
        }
    };

    const createStoreCard = (game, isOwned) => {
        const card = document.createElement('article');
        card.className = 'game-card store-card';

        const cover = document.createElement('div');
        cover.className = 'game-cover';
        if (game.thumbnail) {
            cover.style.backgroundImage = `url("${encodeURI(game.thumbnail)}")`;
        }

        const overlay = document.createElement('div');
        overlay.className = 'cover-overlay';

        const buyWrapper = document.createElement('div');
        const buyBtn = document.createElement('button');
        buyBtn.type = 'button';
        buyBtn.className = 'btn btn-primary buy-button';
        buyBtn.dataset.id = game.id ? String(game.id) : '';
        buyBtn.disabled = isOwned;
        buyBtn.textContent = isOwned ? 'Ejet' : 'Køb';
        buyWrapper.appendChild(buyBtn);

        const infoWrapper = document.createElement('div');
        const infoBtn = document.createElement('button');
        infoBtn.type = 'button';
        infoBtn.className = 'btn btn-secondary info-button';
        infoBtn.dataset.id = game.id ? String(game.id) : '';
        infoBtn.textContent = 'Info';
        infoWrapper.appendChild(infoBtn);

        overlay.appendChild(buyWrapper);
        overlay.appendChild(infoWrapper);
        cover.appendChild(overlay);

        const info = document.createElement('div');
        info.className = 'game-info';

        const title = document.createElement('div');
        title.className = 'game-title';
        title.textContent = game.title || 'Ukendt spil';
        title.title = game.title || '';

        const price = document.createElement('div');
        price.className = `store-price${game.price === 0 ? ' free-price' : ''}`;
        price.textContent = game.price === 0
            ? 'Gratis'
            : game.price == null
                ? 'Pris mangler'
                : `${game.price} credits`;

        info.appendChild(title);
        info.appendChild(price);

        card.appendChild(cover);
        card.appendChild(info);

        return card;
    };

    const renderStoreCategories = (groupedGames, searchQuery, selectedGenre) => {
        categoriesEl.innerHTML = '';

        const entries = Object.entries(groupedGames || {}).filter(
            ([, games]) => Array.isArray(games) && games.length > 0
        );
        const totalGames = entries.reduce((sum, [, games]) => sum + games.length, 0);
        const countText = totalGames === 1 ? '1 spil' : `${totalGames} spil`;
        countBadge.textContent = countText;

        if (totalGames === 0) {
            categoriesEl.classList.add('hidden');
            emptyStateEl.classList.remove('hidden');
            setStatus('');

            if (searchQuery && selectedGenre) {
                emptyTitleEl.textContent = `Ingen spil matcher "${searchQuery}" i genren "${selectedGenre}"`;
                emptyTextEl.textContent = 'Prøv et andet søgeord eller vælg en anden genre.';
                resetBtnEl.classList.remove('hidden');
            } else if (searchQuery) {
                emptyTitleEl.textContent = `Ingen spil matcher "${searchQuery}"`;
                emptyTextEl.textContent = 'Søgningen finder spil, hvis titel indeholder din søgetekst. Prøv et andet søgeord.';
                resetBtnEl.classList.remove('hidden');
            } else if (selectedGenre) {
                emptyTitleEl.textContent = `Ingen spil i genren "${selectedGenre}"`;
                emptyTextEl.textContent = 'Der er ingen spil i denne genre i Game-Store lige nu.';
                resetBtnEl.classList.remove('hidden');
            } else {
                emptyTitleEl.textContent = 'Ingen spil fundet';
                emptyTextEl.textContent = 'Der er ingen tilgængelige spil i Game-Store lige nu.';
                resetBtnEl.classList.add('hidden');
            }
            return;
        }

        emptyStateEl.classList.add('hidden');
        categoriesEl.classList.remove('hidden');

        const fragment = document.createDocumentFragment();
        for (const [genre, games] of entries) {
            const section = document.createElement('section');
            section.className = 'store-category';

            const heading = document.createElement('h2');
            heading.className = 'category-title';
            heading.textContent = genre;

            const row = document.createElement('div');
            row.className = 'store-row';

            for (const game of games) {
                row.appendChild(createStoreCard(game, ownedGameIds.has(game.id)));
            }

            section.appendChild(heading);
            section.appendChild(row);
            fragment.appendChild(section);
        }

        categoriesEl.appendChild(fragment);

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

    const loadStoreGames = async (searchQuery = '', genre = '') => {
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
            ? `/api/games/store?${queryString}`
            : '/api/games/store';

        setStatus('Indlæser Game-Store...');

        try {
            const [storeResponse] = await Promise.all([
                fetch(url, { signal: activeController.signal }),
                ownedGamesPromise
            ]);

            const data = await storeResponse.json();
            if (!storeResponse.ok) {
                throw new Error(data.error || 'Kunne ikke hente spil fra serveren');
            }

            renderStoreCategories(data, trimmedSearch, trimmedGenre);
        } catch (error) {
            if (error.name === 'AbortError') return;
            console.error('Fejl ved indlæsning af store:', error);
            countBadge.textContent = '';
            categoriesEl.innerHTML = '';
            emptyStateEl.classList.add('hidden');
            setStatus(error.message || 'Kunne ikke indlæse spillene lige nu.', true);
        }
    };

    searchForm.addEventListener('submit', (event) => {
        event.preventDefault();
        clearTimeout(debounceTimer);
        updateClearButton();
        void loadStoreGames(searchInput.value, getSelectedGenre());
    });

    searchInput.addEventListener('input', () => {
        updateClearButton();
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            void loadStoreGames(searchInput.value, getSelectedGenre());
        }, 250);
    });

    if (genreSelect) {
        genreSelect.addEventListener('change', () => {
            clearTimeout(debounceTimer);
            updateClearButton();
            void loadStoreGames(searchInput.value, getSelectedGenre());
        });
    }

    const resetFilters = () => {
        clearTimeout(debounceTimer);
        searchInput.value = '';
        if (genreSelect) {
            genreSelect.value = '';
        }
        updateClearButton();
        void loadStoreGames('', '');
        searchInput.focus();
    };

    clearBtn.addEventListener('click', resetFilters);
    resetBtnEl.addEventListener('click', resetFilters);

    categoriesEl.addEventListener('click', (event) => {
        const infoButton = event.target.closest('.info-button');
        if (infoButton && infoButton.dataset.id) {
            window.location.href = `/store/game/${encodeURIComponent(infoButton.dataset.id)}`;
            return;
        }

        const buyButton = event.target.closest('.buy-button');
        if (buyButton && !buyButton.disabled && buyButton.dataset.id) {
            void buyGame(buyButton.dataset.id, buyButton);
        }
    });

    updateClearButton();
    void loadStoreGenres();
    void loadStoreGames('', '');
});
