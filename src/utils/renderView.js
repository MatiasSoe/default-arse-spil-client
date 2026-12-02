const fs = require('node:fs/promises');
const path = require('node:path');

const viewsDirectory = path.join(__dirname, '..', 'Views');
const activeNavigationTokens = {
    library: '{{LIBRARY_ACTIVE}}',
    store: '{{STORE_ACTIVE}}',
    profile: '{{PROFILE_ACTIVE}}',
};

module.exports = async (res, viewName, activeNavigation) => {
    const activeToken = activeNavigationTokens[activeNavigation];
    if (!activeToken) {
        throw new Error(`Unknown active navigation item: ${activeNavigation}`);
    }

    const [page, header] = await Promise.all([
        fs.readFile(path.join(viewsDirectory, viewName), 'utf8'),
        fs.readFile(path.join(viewsDirectory, 'parts', 'header.html'), 'utf8'),
    ]);

    let html = page.replace('<!-- SHARED_HEADER -->', header);
    for (const token of Object.values(activeNavigationTokens)) {
        html = html.replace(token, token === activeToken ? 'active' : '');
    }

    res.status(200).type('html').send(html);
};
