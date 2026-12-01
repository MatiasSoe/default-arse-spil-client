const userCredits = document.getElementById('user-credits');
const username = document.getElementById('user-username');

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
    } catch {
        return false;
    }
};

fetchUserOverview()