document.addEventListener('DOMContentLoaded', () => {
    const detailsSection = document.getElementById('library-game-details');
    const errorSection = document.getElementById('library-game-error');
    const errorTextEl = document.getElementById('library-game-error-text');

    const imageEl = document.getElementById('game-image');
    const titleEl = document.getElementById('game-title');
    const originalTitleEl = document.getElementById('game-original-title');
    const descriptionEl = document.getElementById('game-description');
    const genreEl = document.getElementById('game-genre');
    const platformEl = document.getElementById('game-platform');
    const publisherEl = document.getElementById('game-publisher');
    const developerEl = document.getElementById('game-developer');
    const releaseDateEl = document.getElementById('game-release-date');

    const playTimeEl = document.getElementById('game-playtime');
    const lastPlayedEl = document.getElementById('game-last-played');
    const purchasedAtEl = document.getElementById('game-purchased-at');

    const playBtn = document.getElementById('play-game-btn');
    const favoriteBtn = document.getElementById('favorite-game-btn');
    const refundBtn = document.getElementById('refund-game-btn');
    const actionStatusEl = document.getElementById('game-action-status');

    const nicknameForm = document.getElementById('nickname-form');
    const nicknameInput = document.getElementById('nickname-input');
    const saveNicknameBtn = document.getElementById('save-nickname-btn');
    const resetNicknameBtn = document.getElementById('reset-nickname-btn');
    const nicknameStatusEl = document.getElementById('nickname-status');

    let currentGame = null;
    let currentGameId = null;

    const setStatus = (el, message, type = '') => {
        el.textContent = message;
        el.className = 'status-message';
        if (type === 'error') {
            el.classList.add('status-error');
        } else if (type === 'success') {
            el.classList.add('status-success');
        }
    };

    const formatDateTime = (value, fallback = '-') => {
        if (!value) return fallback;
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return fallback;

        return new Intl.DateTimeFormat('da-DK', {
            dateStyle: 'medium',
            timeStyle: 'short'
        }).format(date);
    };

    const formatPlayTime = (minutes) => {
        const total = typeof minutes === 'number' && Number.isFinite(minutes) && minutes >= 0
            ? Math.floor(minutes)
            : 0;

        if (total < 60) {
            return `${total} min`;
        }

        const hours = Math.floor(total / 60);
        const remainingMinutes = total % 60;
        const hourLabel = hours === 1 ? 'time' : 'timer';

        if (remainingMinutes === 0) {
            return `${hours} ${hourLabel}`;
        }

        return `${hours} ${hourLabel} ${remainingMinutes} min`;
    };

    const showErrorState = (message) => {
        detailsSection.classList.add('hidden');
        errorTextEl.textContent = message || 'Spillet blev ikke fundet i dit bibliotek.';
        errorSection.classList.remove('hidden');
    };

    const renderGameDetails = (game) => {
        currentGame = game;
        favoriteBtn.textContent = game.isFavorite ? '★ Fjern favorit' : '☆ Tilføj favorit';
        favoriteBtn.setAttribute('aria-pressed', String(Boolean(game.isFavorite)));
        favoriteBtn.setAttribute(
            'aria-label',
            game.isFavorite ? 'Fjern spillet fra favoritter' : 'Tilføj spillet til favoritter'
        );

        document.title = `DAMP - ${game.title}`;
        imageEl.src = game.thumbnail || '';
        imageEl.alt = game.title || 'Spillets forsidebillede';

        titleEl.textContent = game.title || 'Ukendt spil';

        const hasCustomNickname = Boolean(
            game.customTitle && game.originalTitle && game.customTitle !== game.originalTitle
        );

        if (hasCustomNickname) {
            originalTitleEl.textContent = `Original titel: ${game.originalTitle}`;
            originalTitleEl.classList.remove('hidden');
            resetNicknameBtn.classList.remove('hidden');
        } else {
            originalTitleEl.textContent = '';
            originalTitleEl.classList.add('hidden');
            resetNicknameBtn.classList.add('hidden');
        }

        nicknameInput.value = game.title || '';
        descriptionEl.textContent = game.short_description || 'Ingen beskrivelse tilgængelig.';
        genreEl.textContent = game.genre || 'Ukendt';
        platformEl.textContent = game.platform || 'Ukendt';
        publisherEl.textContent = game.publisher || 'Ukendt';
        developerEl.textContent = game.developer || 'Ukendt';
        releaseDateEl.textContent = game.release_date || 'Ukendt';

        playTimeEl.textContent = formatPlayTime(game.playTimeMinutes);
        lastPlayedEl.textContent = formatDateTime(game.lastPlayedAt, 'Ikke spillet endnu');
        purchasedAtEl.textContent = formatDateTime(game.purchasedAt, 'Ukendt');
    };

    const loadLibraryGameDetails = async () => {
        const match = window.location.pathname.match(/^\/library\/game\/([^/]+)\/?$/);
        if (!match) {
            showErrorState('Spil-ID mangler i URL.');
            return;
        }

        currentGameId = decodeURIComponent(match[1]);
        if (!currentGameId) {
            showErrorState('Spil-ID mangler i URL.');
            return;
        }

        try {
            const response = await fetch(`/api/profile/me/games/${encodeURIComponent(currentGameId)}`);

            if (response.status === 401) {
                window.location.href = '/login/';
                return;
            }

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Kunne ikke hente spildetaljer');
            }

            if (!data.game) {
                throw new Error('Spildetaljer mangler i svaret fra serveren');
            }

            renderGameDetails(data.game);
        } catch (error) {
            console.error('Fejl ved indlæsning af spildetaljer:', error);
            showErrorState(error.message || 'Kunne ikke indlæse spillet lige nu.');
        }
    };

    playBtn.addEventListener('click', async () => {
        if (!currentGameId || !currentGame) return;

        playBtn.disabled = true;
        playBtn.textContent = 'Starter...';
        setStatus(actionStatusEl, '');

        try {
            const response = await fetch(`/api/profile/me/games/${encodeURIComponent(currentGameId)}/play`, {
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

            if (data.game) {
                renderGameDetails(data.game);
            }

            setStatus(actionStatusEl, `Starter "${currentGame.title}"... Sidst spillet er opdateret.`, 'success');
        } catch (error) {
            console.error('Fejl ved start af spil:', error);
            setStatus(actionStatusEl, error.message || 'Kunne ikke starte spillet', 'error');
        } finally {
            playBtn.disabled = false;
            playBtn.textContent = 'Spil';
        }
    });

    favoriteBtn.addEventListener('click', async () => {
        if (!currentGameId || !currentGame) return;

        const shouldFavorite = !currentGame.isFavorite;
        favoriteBtn.disabled = true;
        favoriteBtn.textContent = 'Opdaterer...';
        setStatus(actionStatusEl, shouldFavorite ? 'Tilføjer favorit...' : 'Fjerner favorit...');

        try {
            const action = shouldFavorite ? 'add' : 'remove';
            const response = await fetch(
                `/api/profile/me/games/favorite/${action}/${encodeURIComponent(currentGameId)}`,
                { method: 'PATCH' }
            );

            if (response.status === 401) {
                window.location.href = '/login/';
                return;
            }

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Kunne ikke opdatere favoritstatus');
            }

            currentGame.isFavorite = data.isFavorite;
            renderGameDetails(currentGame);
            setStatus(actionStatusEl, currentGame.isFavorite
                ? 'Spillet er føjet til favoritter.'
                : 'Spillet er fjernet fra favoritter.', 'success');
        } catch (error) {
            console.error('Fejl ved opdatering af favoritstatus:', error);
            favoriteBtn.textContent = currentGame.isFavorite ? '★ Fjern favorit' : '☆ Tilføj favorit';
            setStatus(actionStatusEl, error.message || 'Kunne ikke opdatere favoritstatus', 'error');
        } finally {
            favoriteBtn.disabled = false;
        }
    });

    const saveNickname = async (newTitle, successMessage) => {
        if (!currentGameId) return;

        const trimmedTitle = newTitle.trim();
        if (!trimmedTitle) {
            setStatus(nicknameStatusEl, 'Nickname må ikke være tomt.', 'error');
            return;
        }

        saveNicknameBtn.disabled = true;
        resetNicknameBtn.disabled = true;
        setStatus(nicknameStatusEl, 'Gemmer...');

        try {
            const response = await fetch(`/api/profile/me/games/${encodeURIComponent(currentGameId)}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ title: trimmedTitle })
            });

            if (response.status === 401) {
                window.location.href = '/login/';
                return;
            }

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Kunne ikke gemme nickname');
            }

            if (data.game) {
                renderGameDetails(data.game);
            }

            setStatus(nicknameStatusEl, successMessage, 'success');
        } catch (error) {
            console.error('Fejl ved opdatering af nickname:', error);
            setStatus(nicknameStatusEl, error.message || 'Kunne ikke gemme nickname', 'error');
        } finally {
            saveNicknameBtn.disabled = false;
            resetNicknameBtn.disabled = false;
        }
    };

    nicknameForm.addEventListener('submit', (event) => {
        event.preventDefault();
        void saveNickname(nicknameInput.value, 'Nickname er opdateret.');
    });

    resetNicknameBtn.addEventListener('click', () => {
        if (!currentGame || !currentGame.originalTitle) return;
        void saveNickname(currentGame.originalTitle, 'Spillets navn er nulstillet til original titel.');
    });

    refundBtn.addEventListener('click', async () => {
        if (!currentGameId || !currentGame) return;

        const gameTitle = currentGame.title || 'spil';
        const shouldRefund = window.confirm(
            `Vil du refundere "${gameTitle}"? Købet skal være inden for de sidste 14 dage.`
        );
        if (!shouldRefund) {
            return;
        }

        refundBtn.disabled = true;
        refundBtn.textContent = 'Refunderer...';
        setStatus(actionStatusEl, '');

        try {
            const response = await fetch(`/api/profile/me/games/${encodeURIComponent(currentGameId)}/refund`, {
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

            window.location.href = '/library/';
        } catch (error) {
            console.error('Fejl ved refundering af spil:', error);
            setStatus(actionStatusEl, error.message || 'Kunne ikke refundere spillet', 'error');
            refundBtn.disabled = false;
            refundBtn.textContent = 'Refundér spil';
        }
    });

    void loadLibraryGameDetails();
});
