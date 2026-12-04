const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_PASSWORD_BYTES = 72;

document.addEventListener('DOMContentLoaded', () => {
    const avatarPreview = document.getElementById('avatar-preview');
    const avatarFallback = document.getElementById('avatar-fallback');
    const displayName = document.getElementById('profile-display-name');
    const displayEmail = document.getElementById('profile-display-email');

    const avatarForm = document.getElementById('avatar-form');
    const avatarInput = document.getElementById('avatar-input');
    const avatarFileName = document.getElementById('avatar-file-name');
    const avatarSubmitBtn = document.getElementById('avatar-submit-btn');
    const avatarStatus = document.getElementById('avatar-status');

    const profileForm = document.getElementById('profile-form');
    const usernameInput = document.getElementById('username');
    const emailInput = document.getElementById('email');
    const descriptionInput = document.getElementById('description');
    const descriptionCount = document.getElementById('description-count');
    const passwordInput = document.getElementById('password');
    const passwordRepeatInput = document.getElementById('password-repeat');
    const profileSubmitBtn = document.getElementById('profile-submit-btn');
    const profileStatus = document.getElementById('profile-status');

    let currentAvatarUrl = '';
    let localPreviewUrl = null;

    const setStatus = (element, message, type = '') => {
        element.textContent = message;
        element.className = 'status-message';
        if (type) {
            element.classList.add(`status-${type}`);
        }
    };

    const updateDescriptionCount = () => {
        descriptionCount.textContent = `${descriptionInput.value.length} / 500`;
    };

    const renderAvatar = (imageUrl, username = '') => {
        if (imageUrl) {
            avatarPreview.src = imageUrl;
            avatarPreview.classList.remove('hidden');
            avatarFallback.classList.add('hidden');
        } else {
            avatarPreview.removeAttribute('src');
            avatarPreview.classList.add('hidden');
            avatarFallback.textContent = username ? username.trim().charAt(0).toUpperCase() : '?';
            avatarFallback.classList.remove('hidden');
        }
    };

    const revokeLocalPreview = () => {
        if (localPreviewUrl) {
            URL.revokeObjectURL(localPreviewUrl);
            localPreviewUrl = null;
        }
    };

    const loadCurrentUser = async () => {
        try {
            const response = await fetch('/api/account/me');
            if (response.status === 401) {
                window.location.href = '/login/';
                return;
            }

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Kunne ikke hente profiloplysninger');
            }

            const { user } = data;
            usernameInput.value = user.username ?? '';
            emailInput.value = user.email ?? '';
            descriptionInput.value = user.description ?? '';
            updateDescriptionCount();

            displayName.textContent = user.username ?? '';
            displayEmail.textContent = user.email ?? '';

            currentAvatarUrl = user.imageUrl ?? '';
            renderAvatar(currentAvatarUrl, user.username);
        } catch (error) {
            console.error('Fejl ved indlæsning af profil:', error);
            setStatus(profileStatus, error.message || 'Kunne ikke indlæse profilen', 'error');
        }
    };

    descriptionInput.addEventListener('input', updateDescriptionCount);

    avatarInput.addEventListener('change', () => {
        setStatus(avatarStatus, '');
        revokeLocalPreview();

        const file = avatarInput.files[0];
        if (!file) {
            avatarFileName.textContent = 'JPEG, PNG eller WebP (maks. 2 MB)';
            avatarSubmitBtn.disabled = true;
            renderAvatar(currentAvatarUrl, usernameInput.value);
            return;
        }

        if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
            setStatus(avatarStatus, 'Kun JPEG, PNG og WebP billeder er tilladt.', 'error');
            avatarInput.value = '';
            avatarFileName.textContent = 'JPEG, PNG eller WebP (maks. 2 MB)';
            avatarSubmitBtn.disabled = true;
            renderAvatar(currentAvatarUrl, usernameInput.value);
            return;
        }

        if (file.size > MAX_AVATAR_BYTES) {
            setStatus(avatarStatus, 'Filen er for stor (maks. 2 MB).', 'error');
            avatarInput.value = '';
            avatarFileName.textContent = 'JPEG, PNG eller WebP (maks. 2 MB)';
            avatarSubmitBtn.disabled = true;
            renderAvatar(currentAvatarUrl, usernameInput.value);
            return;
        }

        avatarFileName.textContent = file.name;
        avatarSubmitBtn.disabled = false;
        localPreviewUrl = URL.createObjectURL(file);
        renderAvatar(localPreviewUrl, usernameInput.value);
    });

    avatarForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        setStatus(avatarStatus, '');

        const file = avatarInput.files[0];
        if (!file) {
            setStatus(avatarStatus, 'Vælg venligst et billede først.', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('avatar', file);

        avatarSubmitBtn.disabled = true;
        avatarSubmitBtn.textContent = 'Uploader...';

        try {
            const response = await fetch('/api/profile/me/avatar', {
                method: 'PATCH',
                body: formData,
            });

            if (response.status === 401) {
                window.location.href = '/login/';
                return;
            }

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Kunne ikke uploade profilbillede');
            }

            revokeLocalPreview();
            currentAvatarUrl = data.profile.imageUrl ?? '';
            renderAvatar(currentAvatarUrl, data.profile.username);

            avatarInput.value = '';
            avatarFileName.textContent = 'JPEG, PNG eller WebP (maks. 2 MB)';
            setStatus(avatarStatus, 'Profilbilledet blev opdateret!', 'success');
        } catch (error) {
            console.error('Fejl ved upload af avatar:', error);
            setStatus(avatarStatus, error.message || 'Upload fejlede', 'error');
            avatarSubmitBtn.disabled = false;
        } finally {
            avatarSubmitBtn.textContent = 'Upload profilbillede';
        }
    });

    profileForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        setStatus(profileStatus, '');

        const username = usernameInput.value.trim();
        const email = emailInput.value.trim();
        const description = descriptionInput.value.trim();
        const password = passwordInput.value;
        const passwordRepeat = passwordRepeatInput.value;

        if (password || passwordRepeat) {
            if (password !== passwordRepeat) {
                setStatus(profileStatus, 'Adgangskoderne er ikke ens.', 'error');
                return;
            }
            if (password.length < 8) {
                setStatus(profileStatus, 'Adgangskoden skal være mindst 8 tegn.', 'error');
                return;
            }
            if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
                setStatus(profileStatus, `Adgangskoden må højst fylde ${MAX_PASSWORD_BYTES} bytes.`, 'error');
                return;
            }
        }

        const payload = { username, email, description };
        if (password) {
            payload.password = password;
        }

        profileSubmitBtn.disabled = true;
        profileSubmitBtn.textContent = 'Gemmer...';

        try {
            const response = await fetch('/api/profile/me', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            if (response.status === 401) {
                window.location.href = '/login/';
                return;
            }

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Kunne ikke opdatere profilen');
            }

            displayName.textContent = data.profile.username;
            displayEmail.textContent = email.toLowerCase();
            emailInput.value = email.toLowerCase();
            usernameInput.value = data.profile.username;
            descriptionInput.value = data.profile.description ?? '';
            updateDescriptionCount();

            if (!currentAvatarUrl) {
                renderAvatar('', data.profile.username);
            }

            passwordInput.value = '';
            passwordRepeatInput.value = '';
            setStatus(profileStatus, 'Dine profiloplysninger blev gemt!', 'success');
        } catch (error) {
            console.error('Fejl ved opdatering af profil:', error);
            setStatus(profileStatus, error.message || 'Opdatering fejlede', 'error');
        } finally {
            profileSubmitBtn.disabled = false;
            profileSubmitBtn.textContent = 'Gem ændringer';
        }
    });

    void loadCurrentUser();
});
