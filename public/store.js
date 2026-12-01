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
                button.textContent = 'Ejet';
                alert(data.error || 'Du ejer allerede dette spil');
                return;
            }
            throw new Error(data.error || 'Kunne ikke købe spillet');
        }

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

const loadStoreGames = async () => {
    const container = document.getElementById('store-categories');

    try {
        const [storeResponse, ownedGameIds] = await Promise.all([
            fetch('/api/games/store'),
            fetchOwnedGameIds()
        ]);

        if (!storeResponse.ok) {
            throw new Error('Kunne ikke hente spil fra serveren');
        }

        const groupedGames = await storeResponse.json();
        container.innerHTML = '';

        for (const [genre, games] of Object.entries(groupedGames)) {
            const cardsHtml = games.map(game => {
                const isOwned = ownedGameIds.has(game.id);
                return `
        <article class="game-card store-card">
          <div class="game-cover" style="background-image: url('${game.thumbnail}');">
            <div class="cover-overlay">
                <div>
                    <button
                        class="btn btn-primary buy-button"
                        data-id="${game.id}"
                        ${isOwned ? 'disabled' : ''}
                    >${isOwned ? 'Ejet' : 'Køb'}</button>
                </div>
                <div>
                    <button class="btn btn-secondary info-button" data-id="${game.id}">Info</button>
                </div>
            </div>
          </div>
          <div class="game-info">
            <div class="game-title">${game.title}</div>
            <div class="store-price${game.price === 0 ? ' free-price' : ''}">${
                game.price === 0
                    ? 'Gratis'
                    : game.price == null
                        ? 'Pris mangler'
                        : `${game.price} credits`
            }</div>
          </div>
        </article>
      `;
            }).join('');

            container.innerHTML += `
        <section class="store-category">
          <h2 class="category-title">${genre}</h2>
          <div class="store-row">${cardsHtml}</div>
        </section>
      `;
        }
    } catch (error) {
        console.error('Fejl ved indlæsning af store:', error);
        container.innerHTML = '<p>Kunne ikke indlæse spillene lige nu.</p>';
    }

    container.addEventListener('click', (event) => {
        const infoButton = event.target.closest('.info-button');
        if (infoButton) {
            window.location.href =
                `/store/game/${encodeURIComponent(infoButton.dataset.id)}`;
            return;
        }

        const buyButton = event.target.closest('.buy-button');
        if (buyButton && !buyButton.disabled) {
            void buyGame(buyButton.dataset.id, buyButton);
        }
    });
};

loadStoreGames();
