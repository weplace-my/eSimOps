import express from 'express';
import productRoutes from './modules/products/product.routes.js';
import configRoutes from './modules/config/config.routes.js';
import listingRoutes from './modules/listings/listing.routes.js';
import orderRoutes from './modules/orders/order.routes.js';
import webhookRoutes from './modules/webhooks/webhook.routes.js';
import refundRoutes from './modules/refunds/refund.routes.js';
import qrRoutes from './modules/qr/qr.routes.js';

const app = express();

app.use(express.json());
app.use(express.static('public'));

app.use('/api/products', productRoutes);
app.use('/api/config', configRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/refunds', refundRoutes);
app.use('/api/qr', qrRoutes);

export default app;
