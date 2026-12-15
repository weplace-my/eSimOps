import * as listingService from './listing.service.js';

export async function getListings(req, res, next) {
    try {
        res.json(await listingService.getListings());
    } catch (error) {
        next(error);
    }
}

export async function updatePrice(req, res, next) {
    try {
        res.json(await listingService.updatePrice(Number(req.params.id), req.body.overridePrice));
    } catch (error) {
        if (error.status) return res.status(error.status).json({ message: error.message });
        next(error);
    }
}


export async function updateListing(req, res, next) {
    try {
        res.json(await listingService.updateListing(Number(req.params.id), req.body.planName));
    } catch (error) {
        if (error.status) return res.status(error.status).json({ message: error.message });
        next(error);
    }
}
