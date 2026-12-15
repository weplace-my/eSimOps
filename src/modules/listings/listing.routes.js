import { Router } from 'express';
import * as listingController from './listing.controller.js';

const router = Router();

router.get('/', listingController.getListings);
router.patch('/variations/:id/price', listingController.updatePrice);
router.patch('/:id', listingController.updateListing);

export default router;
