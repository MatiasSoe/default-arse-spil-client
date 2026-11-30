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

        const response = await fetch(`/api/games/store/${encodeURIComponent(id)}`);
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
    } catch (err) {
        console.error('Fejl ved indlæsning af store:', err);
        alert(err);
    }
}

loadGameInfo();