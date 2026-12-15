import prisma from '../../config/database.js';

const refundInclude = {
    order: {
        include: {
            units: { include: { product: true, variation: { include: { listing: true } } } }
        }
    }
};

export async function findRefunds() {
    return prisma.refund.findMany({ include: refundInclude, orderBy: { createdAt: 'desc' } });
}

export async function updateRefund(id, { status, buyerRefundAmount, providerCreditMyr }) {
    return prisma.$transaction(async tx => {
        const refund = await tx.refund.findUnique({ where: { id }, include: { order: true } });
        if (!refund) throw Object.assign(new Error('Refund request not found'), { status: 404 });
        if (refund.status === 'REFUNDED' && status !== 'REFUNDED') {
            throw Object.assign(new Error('A completed refund cannot be changed'), { status: 409 });
        }
        const providerCreditUsd = (Number(providerCreditMyr) / Number(refund.exchangeRate || 4)).toFixed(6);

        await tx.refund.update({
            where: { id },
            data: { status, buyerRefundAmount, providerCreditUsd }
        });

        if (status === 'REFUNDED') {
            await tx.order.update({ where: { id: refund.orderId }, data: { status: 'REFUNDED', refundedAt: new Date() } });
            await tx.orderUnit.updateMany({
                where: { orderId: refund.orderId },
                data: { fulfillmentStatus: 'REFUNDED', iccid: null, activationCode: null, lpaString: null }
            });
        } else if (status === 'REJECTED') {
            await tx.order.update({ where: { id: refund.orderId }, data: { status: refund.previousOrderStatus, refundedAt: null } });
        } else {
            await tx.order.update({ where: { id: refund.orderId }, data: { status: 'REFUND_PENDING', refundedAt: null } });
        }

        return tx.refund.findUnique({ where: { id }, include: refundInclude });
    });
}
