const userCredits = document.getElementById('user-credits');
const username = document.getElementById('user-username');
const userAvatar = document.getElementById('user-avatar');
const userAvatarFallback = document.getElementById('user-avatar-fallback');
const addCreditsButton = document.getElementById('add-credits-btn');

const showAvatarFallback = () => {
    userAvatar.classList.add('hidden');
    userAvatarFallback.classList.remove('hidden');
};

userAvatar.addEventListener('error', showAvatarFallback);


document.addEventListener('credits-updated', (event) => {
    userCredits.textContent = `${event.detail.credits} credits`;
});

const fetchUserOverview = async () => {
    try {
        const response = await fetch('/api/profile/me/overview');
        if (!response.ok) return false;
        const data = await response.json();
        const overview = data.overview || {};
        userCredits.textContent = overview.credits + ' credits' || 'Ukendt antal credits';
        username.textContent = overview.username || 'Ukendt brugernavn';

        if (overview.imageUrl) {
            userAvatar.src = overview.imageUrl;
            userAvatar.classList.remove('hidden');
            userAvatarFallback.classList.add('hidden');
        } else {
            userAvatar.removeAttribute('src');
            showAvatarFallback();
        }
    } catch {
        return false;
    }
};

if (addCreditsButton) {
    addCreditsButton.addEventListener('click', async () => {
            addCreditsButton.disabled = true;

            try {
                const response = await fetch('/api/profile/me/addCredits', {
                    method: 'POST'
                });

                if (!response.ok) {
                    throw new Error('Kunne ikke tilføje credits');
                }

                await fetchUserOverview();
            } catch (error) {
                console.error('Fejl ved tilføjelse af credits:', error);
                alert(error.message);
            } finally {
                addCreditsButton.disabled = false;
            }
    });
}


fetchUserOverview()