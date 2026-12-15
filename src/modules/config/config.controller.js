import * as configService from './config.service.js';

export async function getConfig(req, res, next) {
    try {
        res.json(await configService.getConfig());
    } catch (error) {
        next(error);
    }
}

export async function groupListings(req, res, next) {
    try {
        res.json(await configService.saveAndGroup(req.body.configs));
    } catch (error) {
        if (error.status) return res.status(error.status).json({ message: error.message });
        next(error);
    }
}
