const express = require('express');
const cookieParser = require('cookie-parser');
const authRoutes = require('./auth/auth.routes');
const usersRoutes = require('./users/users.routes');
const adminRoutes = require('./admin/admin.routes');
const errorHandler = require('./common/middlewares/error-handler');
const notFound = require('./common/middlewares/not-found');

const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/admin', adminRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
