import prisma from '../../config/database.js';

export async function findOrderUnitsByDeliveryToken(token, variationId, unitNumber) {
    return prisma.order.findUnique({
        where: { deliveryToken: token },
        include: {
            refund: true,
            units: {
                where: {
                    ...(variationId ? { variationId } : {}),
                    ...(unitNumber ? { unitNumber } : {})
                },
                include: { product: true, variation: { include: { listing: true } } },
                orderBy: [{ variationId: 'asc' }, { unitNumber: 'asc' }]
            }
        }
    });
}

export async function activateUnitByDeliveryToken(token, variationId, unitNumber) {
    return prisma.$transaction(async tx => {
        const order = await tx.order.findUnique({
            where: { deliveryToken: token },
            include: { refund: true, units: true }
        });
        if (!order) throw Object.assign(new Error('Order not found'), { status: 404 });
        if (order.status === 'REFUNDED' || order.status === 'REFUND_PENDING' || order.refund?.status === 'PENDING' || order.refund?.status === 'REFUNDED') {
            throw Object.assign(new Error('This eSIM cannot be activated while a refund is pending or completed'), { status: 409 });
        }

        const unit = order.units.find(item => item.variationId === variationId && item.unitNumber === unitNumber);
        if (!unit) throw Object.assign(new Error('eSIM unit not found'), { status: 404 });
        if (unit.providerStatus === 'FAILED' || !unit.lpaString) {
            throw Object.assign(new Error('This eSIM has no activation code'), { status: 409 });
        }
        if (unit.fulfillmentStatus === 'REFUNDED') {
            throw Object.assign(new Error('A refunded eSIM cannot be activated'), { status: 409 });
        }

        if (unit.fulfillmentStatus !== 'FULFILLED') {
            await tx.orderUnit.update({ where: { id: unit.id }, data: { fulfillmentStatus: 'FULFILLED' } });
        }

        const remainingUnits = order.units.filter(item => item.providerStatus !== 'FAILED' && item.fulfillmentStatus !== 'REFUNDED');
        const allDelivered = remainingUnits.every(item => item.id === unit.id || item.fulfillmentStatus === 'FULFILLED');
        const updatedOrder = allDelivered
            ? await tx.order.update({ where: { id: order.id }, data: { status: 'COMPLETED' }, select: { status: true } })
            : { status: order.status };

        return { orderNumber: order.orderNumber, unitNumber: unit.unitNumber, fulfillmentStatus: 'FULFILLED', orderStatus: updatedOrder.status };
    });
}
