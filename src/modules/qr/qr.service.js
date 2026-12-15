import * as repository from './qr.repository.js';

export async function getQrCodes(tokenValue, variationValue, unitNumberValue) {
    const token = typeof tokenValue === 'string' ? tokenValue.trim() : '';
    if (!/^(?:[0-9a-f]{32}|[0-9a-f-]{36})$/i.test(token)) {
        throw Object.assign(new Error('This QR link is not valid'), { status: 400 });
    }

    let variationId;
    if (variationValue !== undefined) {
        variationId = Number(variationValue);
        if (!Number.isInteger(variationId) || variationId < 1) {
            throw Object.assign(new Error('This item link is not valid'), { status: 400 });
        }
    }

    let unitNumber;
    if (unitNumberValue !== undefined) {
        unitNumber = Number(unitNumberValue);
        if (!Number.isInteger(unitNumber) || unitNumber < 1) {
            throw Object.assign(new Error('This QR code link is not valid'), { status: 400 });
        }
    }

    const order = await repository.findOrderUnitsByDeliveryToken(token, variationId, unitNumber);
    if (!order) throw Object.assign(new Error('Order not found'), { status: 404 });
    if (order.status === 'REFUNDED' || order.refund?.status === 'PENDING' || order.refund?.status === 'REFUNDED') {
        throw Object.assign(new Error('QR codes are unavailable for this order'), { status: 410 });
    }

    const units = order.units.filter(unit => unit.providerStatus !== 'FAILED' && unit.fulfillmentStatus !== 'REFUNDED' && unit.lpaString);
    if (!units.length) throw Object.assign(new Error('No eSIM QR codes are available for this item'), { status: 404 });

    return {
        orderNumber: order.orderNumber,
        units: units.map(unit => ({
            unitNumber: unit.unitNumber,
            productName: unit.product.productName,
            planName: unit.variation.listing.planName,
            dataAllowance: unit.variation.dataAllowance,
            days: unit.variation.days,
            variationId: unit.variationId,
            fulfillmentStatus: unit.fulfillmentStatus,
            lpaString: unit.lpaString
        }))
    };
}

export async function activateUnit(tokenValue, variationValue, unitNumberValue) {
    const token = typeof tokenValue === 'string' ? tokenValue.trim() : '';
    const variationId = Number(variationValue);
    const unitNumber = Number(unitNumberValue);
    if (!/^(?:[0-9a-f]{32}|[0-9a-f-]{36})$/i.test(token)) {
        throw Object.assign(new Error('This QR link is not valid'), { status: 400 });
    }
    if (!Number.isInteger(variationId) || variationId < 1 || !Number.isInteger(unitNumber) || unitNumber < 1) {
        throw Object.assign(new Error('This eSIM unit link is not valid'), { status: 400 });
    }
    return repository.activateUnitByDeliveryToken(token, variationId, unitNumber);
}
