document.addEventListener('DOMContentLoaded', () => {
    const searchForm = document.getElementById('library-search-form');
    const searchInput = document.getElementById('library-search-input');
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

    const updateClearButton = () => {
        if (searchInput.value.trim().length > 0) {
            clearBtn.classList.remove('hidden');
        } else {
            clearBtn.classList.add('hidden');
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
        playBtn.dataset.title = game.title || 'spil';

        const infoBtn = document.createElement('button');
        infoBtn.type = 'button';
        infoBtn.className = 'btn btn-secondary info-button';
        infoBtn.textContent = 'Info';
        if (game.id !== undefined && game.id !== null) {
            infoBtn.dataset.gameId = String(game.id);
        }

        const refundBtn = document.createElement('button');
        refundBtn.type = 'button';
        refundBtn.className = 'btn btn-secondary refund-button';
        refundBtn.textContent = 'Refundér';
        if (game.id !== undefined && game.id !== null) {
            refundBtn.dataset.gameId = String(game.id);
        }
        refundBtn.dataset.title = game.title || 'spil';

        overlay.appendChild(playBtn);
        overlay.appendChild(infoBtn);
        overlay.appendChild(refundBtn);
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

    const refundGame = async (gameId, button, gameTitle) => {
        button.disabled = true;
        button.textContent = 'Refunderer...';

        try {
            const response = await fetch(`/api/profile/me/games/${encodeURIComponent(gameId)}/refund`, {
                method: 'POST'
            });

            if (response.status === 401) {
                window.location.href = '/login/';
                return;
            }

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Kunne ikke refundere spillet');
            }

            const refund = data.refund || {};
            if (typeof refund.credits === 'number') {
                document.dispatchEvent(new CustomEvent('credits-updated', {
                    detail: { credits: refund.credits }
                }));
            }

            setStatus(`"${gameTitle}" blev refunderet.`);
            await loadLibraryGames(searchInput.value);
        } catch (error) {
            console.error('Fejl ved refundering af spil:', error);
            alert(error.message || 'Kunne ikke refundere spillet');
            button.disabled = false;
            button.textContent = 'Refundér';
        }
    };

    const renderGames = (games, searchQuery) => {
        gridEl.innerHTML = '';

        const countText = games.length === 1 ? '1 spil' : `${games.length} spil`;
        countBadge.textContent = countText;

        if (games.length === 0) {
            gridEl.classList.add('hidden');
            emptyStateEl.classList.remove('hidden');

            if (searchQuery) {
                emptyTitleEl.textContent = `Ingen spil matcher "${searchQuery}"`;
                emptyTextEl.textContent = 'Søgningen finder spil, hvis titel starter med din søgetekst. Prøv et andet søgeord.';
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

        if (searchQuery) {
            setStatus(`Viser ${countText} for "${searchQuery}"`);
        } else {
            setStatus('');
        }
    };

    const loadLibraryGames = async (searchQuery = '') => {
        if (activeController) {
            activeController.abort();
        }
        activeController = new AbortController();

        const trimmed = searchQuery.trim();
        const url = trimmed
            ? `/api/profile/me/games?search=${encodeURIComponent(trimmed)}`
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
            renderGames(games, trimmed);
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
        void loadLibraryGames(searchInput.value);
    });

    searchInput.addEventListener('input', () => {
        updateClearButton();
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            void loadLibraryGames(searchInput.value);
        }, 250);
    });

    const resetSearch = () => {
        clearTimeout(debounceTimer);
        searchInput.value = '';
        updateClearButton();
        void loadLibraryGames('');
        searchInput.focus();
    };

    clearBtn.addEventListener('click', resetSearch);
    resetBtnEl.addEventListener('click', resetSearch);

    gridEl.addEventListener('click', (event) => {
        const refundBtn = event.target.closest('.refund-button');
        if (refundBtn && refundBtn.dataset.gameId) {
            const gameTitle = refundBtn.dataset.title || 'spil';
            const shouldRefund = window.confirm(
                `Vil du refundere "${gameTitle}"? Købet skal være inden for de sidste 14 dage.`
            );
            if (!shouldRefund) {
                return;
            }
            void refundGame(refundBtn.dataset.gameId, refundBtn, gameTitle);
            return;
        }

        const infoBtn = event.target.closest('.info-button');
        if (infoBtn && infoBtn.dataset.gameId) {
            window.location.href = `/store/game/${encodeURIComponent(infoBtn.dataset.gameId)}`;
            return;
        }

        const playBtn = event.target.closest('.play-button');
        if (playBtn) {
            const gameTitle = playBtn.dataset.title || 'spil';
            setStatus(`Starter "${gameTitle}"...`);
        }
    });

    updateClearButton();
    void loadLibraryGames('');
});
