import { Router } from 'express';
import * as controller from './refund.controller.js';

const router = Router();
router.get('/', controller.getRefunds);
router.patch('/:id', controller.updateRefund);
export default router;
