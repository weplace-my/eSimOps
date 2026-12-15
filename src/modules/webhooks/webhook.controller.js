import * as webhookService from './webhook.service.js';

async function receiveEvent(req, res, next, platform = null) {
    try {
        const result = await webhookService.receiveMockEvent(req.body, platform);
        res.status(result.event === 'ORDER_CREATED' ? 201 : 200).json(result);
    } catch (error) {
        if (error.status) return res.status(error.status).json({ message: error.message });
        next(error);
    }
}

export function receiveMockEvent(req, res, next) {
    return receiveEvent(req, res, next);
}

export function receiveWebMockEvent(req, res, next) {
    return receiveEvent(req, res, next, 'WEB');
}

export function receiveLazadaMockEvent(req, res, next) {
    return receiveEvent(req, res, next, 'LZ');
}

export function receiveShopeeMockEvent(req, res, next) {
    return receiveEvent(req, res, next, 'SP');
}
