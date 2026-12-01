const checkIfOwned = async (gameId) => {
    try {
        const response = await fetch('/api/profile/me/games');
        if (!response.ok) return false;
        const data = await response.json();
        const games = Array.isArray(data.games) ? data.games : [];
        return games.some((ownedGame) => ownedGame.id === gameId);
    } catch {
        return false;
    }
};

const setupBuyButton = (gameId, isAlreadyOwned) => {
    const buyButton = document.getElementById('buy-game-btn');
    if (!buyButton) return;

    if (isAlreadyOwned) {
        buyButton.disabled = true;
        buyButton.textContent = 'Ejet';
        return;
    }

    buyButton.addEventListener('click', async () => {
        buyButton.disabled = true;
        buyButton.textContent = 'Køber...';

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
                    buyButton.textContent = 'Ejet';
                    alert(data.error || 'Du ejer allerede dette spil');
                    return;
                }
                throw new Error(data.error || 'Kunne ikke købe spillet');
            }

            buyButton.textContent = 'Ejet';
            alert(`Spil købt! Du har nu ${data.purchase.credits} credits tilbage.`);
        } catch (error) {
            console.error('Fejl ved køb af spil:', error);
            alert(error.message || 'Kunne ikke købe spillet');
            buyButton.disabled = false;
            buyButton.textContent = 'Køb';
        }
    });
};

const loadGameInfo = async () => {
    try {
        const match = window.location.pathname.match(/^\/store\/game\/([^/]+)\/?$/);

        if (!match) {
            throw new Error('Game ID mangler i URL');
        }

        const id = decodeURIComponent(match[1]);

        if (!id) {
            throw new Error('Game ID mangler i URL');
        }

        const [response, isOwned] = await Promise.all([
            fetch(`/api/games/store/${encodeURIComponent(id)}`),
            checkIfOwned(id)
        ]);

        if (!response.ok) {
            throw new Error('Kunne ikke hente spillet');
        }

        const game = await response.json();

        document.getElementById('game-title').textContent = game.title;
        document.getElementById('game-image').src = game.thumbnail;
        document.getElementById('game-image').alt = game.title;
        document.getElementById('game-description').textContent = game.short_description;
        document.getElementById('game-genre').textContent = game.genre;
        document.getElementById('game-platform').textContent = game.platform;
        document.getElementById('game-publisher').textContent = game.publisher;
        document.getElementById('game-developer').textContent = game.developer;
        document.getElementById('game-release-date').textContent = game.release_date;

        const priceElement = document.getElementById('game-price');
        priceElement.textContent = game.price === 0
            ? 'Gratis'
            : game.price == null
                ? 'Pris mangler'
                : `${game.price} credits`;
        priceElement.classList.toggle('free-price', game.price === 0);

        setupBuyButton(game.id, isOwned);
    } catch (err) {
        console.error('Fejl ved indlæsning af store:', err);
        alert(err);
    }
};

loadGameInfo();
