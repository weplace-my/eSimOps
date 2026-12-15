import * as service from './refund.service.js';

export async function getRefunds(req, res, next) {
    try { res.json(await service.getRefunds()); }
    catch (error) { next(error); }
}

export async function updateRefund(req, res, next) {
    try { res.json(await service.updateRefund(req.params.id, req.body)); }
    catch (error) {
        if (error.status) return res.status(error.status).json({ message: error.message });
        next(error);
    }
}
