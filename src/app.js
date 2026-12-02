const path = require("path");
const express = require("express");
const morgan = require("morgan");
const cookieParser = require('cookie-parser');
const userRouter = require('./Routes/userRoutes');
const gameRouter = require('./Routes/gameRoutes');
const accountRoutes = require("./Routes/accountRoutes");
const profileRoutes = require("./Routes/profileRoutes");
const storeRoutes = require("./Routes/html/storeRoutes");
const profilePageRoutes = require("./Routes/html/profilePageRoutes");
const libraryRoutes = require("./Routes/html/libraryRoutes");
const generalRoutes = require("./Routes/html/generalRoutes");

const notFoundHandler = require("./Middleware/notFoundHandler")
const errorHandler = require("./Middleware/errorHandler")

const app = express();

app.use(morgan("dev"));
app.use(express.json());
app.use(cookieParser());
app.use('/api/users', userRouter);
app.use('/api/games', gameRouter);
app.use('/api/account', accountRoutes);
app.use('/api/profile', profileRoutes);
app.use('/library', libraryRoutes);
app.use('/store', storeRoutes);
app.use('/profile', profilePageRoutes);
app.use('/general/navigation', generalRoutes);


app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads'), {
    setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
    }
}));
app.use(express.static("public/static"))
app.use(express.static("public"));

app.use(notFoundHandler)
app.use(errorHandler);

module.exports = app;
