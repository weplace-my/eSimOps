import * as service from './qr.service.js';

export async function getQrCodes(req, res, next) {
    try { res.json(await service.getQrCodes(req.params.token, req.query.variationId, req.query.unitNumber)); }
    catch (error) {
        if (error.status) return res.status(error.status).json({ message: error.message });
        next(error);
    }
}

export async function activateUnit(req, res, next) {
    try { res.json(await service.activateUnit(req.params.token, req.body?.variationId, req.body?.unitNumber)); }
    catch (error) {
        if (error.status) return res.status(error.status).json({ message: error.message });
        next(error);
    }
}
