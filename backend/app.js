const express = require('express');
const cors = require('cors');

const { corsOptions } = require('./config/env');
const { uploadDir } = require('./middlewares/upload.middleware');
const { notFoundHandler, errorHandler } = require('./middlewares/error.middleware');

const authRoutes = require('./routes/auth.routes');
const orderRoutes = require('./routes/order.routes');
const productRoutes = require('./routes/product.routes');
const masterRoutes = require('./routes/master.routes');
const shippingRoutes = require('./routes/shipping.routes');
const settingsRoutes = require('./routes/settings.routes');

const app = express();

// Backend berjalan di belakang satu proxy (Nginx), jadi IP klien dibaca dari X-Forwarded-For.
// Tanpa ini semua pengunjung dihitung sebagai satu IP oleh rate limiter.
app.set('trust proxy', 1);

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(uploadDir));

app.use('/api', authRoutes);
app.use('/api', orderRoutes);
app.use('/api', productRoutes);
app.use('/api', masterRoutes);
app.use('/api', shippingRoutes);
app.use('/api', settingsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
