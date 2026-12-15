import { Router } from 'express';
import * as orderController from './order.controller.js';

const router = Router();
router.get('/', orderController.getOrders);
router.patch('/:id/status', orderController.updateOrderStatus);
export default router;
