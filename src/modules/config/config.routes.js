import { Router } from 'express';
import * as configController from './config.controller.js';

const router = Router();

router.get('/', configController.getConfig);
router.post('/group', configController.groupListings);

export default router;
