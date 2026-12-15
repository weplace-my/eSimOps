import * as orderService from './order.service.js';

export async function getOrders(req, res, next) {
    try { res.json(await orderService.getOrders()); }
    catch (error) { next(error); }
}

export async function updateOrderStatus(req, res, next) {
    try { res.json(await orderService.updateOrderStatus(req.params.id, req.body?.status)); }
    catch (error) {
        if (error.status) return res.status(error.status).json({ message: error.message });
        next(error);
    }
}

