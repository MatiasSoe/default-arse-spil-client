const toggle = document.getElementById('profile-menu-toggle');
const dropdown = document.getElementById('profile-dropdown');

toggle.addEventListener('click', () => {
    dropdown.hidden = !dropdown.hidden;
    toggle.setAttribute('aria-expanded', String(!dropdown.hidden));
});

document.getElementById('logout-button').addEventListener('click', async () => {
    const response = await fetch('/api/account/logout', { method: 'POST' });

    if (!response.ok) {
        throw new Error('Kunne ikke logge ud');
    }

    window.location.href = '/login/';
});