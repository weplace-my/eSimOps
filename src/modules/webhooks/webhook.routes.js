import { Router } from 'express';
import * as webhookController from './webhook.controller.js';

const router = Router();

// Local assessment route: the UI sends sample marketplace events here.
router.post('/mock', webhookController.receiveMockEvent);
router.post('/web', webhookController.receiveWebMockEvent);
router.post('/lazada', webhookController.receiveLazadaMockEvent);
router.post('/shopee', webhookController.receiveShopeeMockEvent);

export default router;
