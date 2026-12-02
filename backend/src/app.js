const path = require('node:path');
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const authRoutes = require('./auth/auth.routes');
const usersRoutes = require('./users/users.routes');
const adminRoutes = require('./admin/admin.routes');
const profilesRoutes = require('./profiles/profiles.routes');
const categoriesRoutes = require('./categories/categories.routes');
const servicesRoutes = require('./services/services.routes');
const contractsRoutes = require('./contracts/contracts.routes');
const reviewsRoutes = require('./reviews/reviews.routes');
const errorHandler = require('./common/middlewares/error-handler');
const notFound = require('./common/middlewares/not-found');

const app = express();

app.disable('x-powered-by');
app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5500',
    credentials: true,
  }),
);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/profiles', profilesRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/contracts', contractsRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use(express.static(path.resolve(__dirname, '../../frontend')));
app.use(notFound);
app.use(errorHandler);

module.exports = app;
