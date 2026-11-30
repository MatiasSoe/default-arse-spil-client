const path = require('node:path');

exports.getLibraryPage = async (_req, res) => {
    res.status(200).type('html').sendFile(path.join(__dirname, '../Views/library.html'));
};
