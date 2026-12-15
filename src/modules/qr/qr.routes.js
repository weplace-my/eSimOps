import { Router } from 'express';
import * as controller from './qr.controller.js';

const router = Router();
router.get('/:token', controller.getQrCodes);
router.patch('/:token/activate', controller.activateUnit);
export default router;
