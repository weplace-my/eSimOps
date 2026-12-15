import { randomUUID } from 'node:crypto';
import prisma from '../../config/database.js';

export async function createMockOrder({ items, buyerName, buyerEmail, externalOrderId, platform, mockProviderResult }) {
    try {
        return await prisma.$transaction(async tx => {
            const preparedItems = [];
            for (const item of items) {
                const variation = await tx.listingVariation.findFirst({
                    where: { id: item.variationId, isActive: true, listing: { isActive: true }, product: { isActive: true } },
                    include: { product: true }
                });
                if (!variation) throw Object.assign(new Error('A selected listing item is no longer available'), { status: 404 });
                if (variation.platform !== platform) {
                    throw Object.assign(new Error('All items in an order must use the same platform'), { status: 400 });
                }
                const unitPrice = variation.overridePrice ?? variation.defaultPrice;
                const unitPriceCents = Math.round(Number(unitPrice) * 100);
                preparedItems.push({
                    variation,
                    quantity: item.quantity,
                    unitPrice,
                    unitPriceCents,
                    lineTotalCents: unitPriceCents * item.quantity
                });
            }

            const config = await tx.platformConfig.findUnique({ where: { platform } });
            const totalCents = preparedItems.reduce((sum, item) => sum + item.lineTotalCents, 0);
            const orderNumber = 'DEMO-' + Date.now() + '-' + randomUUID().slice(0, 8);
            const order = await tx.order.create({
                data: {
                    orderNumber, externalOrderId, channel: platform, buyerName,
                    buyerEmail: buyerEmail || null, totalPrice: (totalCents / 100).toFixed(2),
                    commissionPercent: config?.commissionPercent ?? 0,
                    deliveryToken: randomUUID(),
                    status: mockProviderResult === 'FAILED' ? 'FAILED' : 'COMPLETED'
                }
            });

            for (const item of preparedItems) {
                const orderItem = await tx.orderItem.create({
                    data: {
                        orderId: order.id,
                        variationId: item.variation.id,
                        productId: item.variation.productId,
                        quantity: item.quantity,
                        unitPrice: item.unitPrice,
                        lineTotal: (item.lineTotalCents / 100).toFixed(2)
                    }
                });
                await tx.orderUnit.createMany({
                    data: Array.from({ length: item.quantity }, (_, index) => {
                        const activationCode = mockProviderResult === 'SUCCESS'
                            ? 'MOCK-' + randomUUID().replaceAll('-', '').toUpperCase()
                            : null;
                        return {
                            orderId: order.id,
                            orderItemId: orderItem.id,
                            variationId: item.variation.id,
                            productId: item.variation.productId,
                            unitNumber: index + 1,
                            sellingPrice: item.unitPrice,
                            costUsd: item.variation.product.netPrice,
                            exchangeRate: config?.exchangeRate ?? 4,
                            idempotencyKey: randomUUID(),
                            providerStatus: mockProviderResult,
                            activationCode,
                            lpaString: activationCode ? `LPA:1$mock.smdp.example$${activationCode}` : null
                        };
                    })
                });
            }

            return tx.order.findUnique({
                where: { id: order.id },
                include: { units: true, items: true }
            });
        });
    } catch (error) {
        if (error.code === 'P2002') throw Object.assign(new Error('This order reference was already used'), { status: 409 });
        throw error;
    }
}

export async function findOrders() {
    return prisma.order.findMany({
        include: { refund: true, units: { include: { product: true, variation: { include: { listing: true } } } } },
        orderBy: { createdAt: 'desc' }
    });
}

export async function findOrderByExternalId(externalOrderId) {
    return prisma.order.findUnique({
        where: { externalOrderId },
        include: { items: true, refund: true, units: { include: { product: true, variation: { include: { listing: true } } } } }
    });
}

export async function updateOrderStatus(id, status) {
    const order = await prisma.order.findUnique({ where: { id }, include: { refund: true } });
    if (!order) throw Object.assign(new Error('Order not found'), { status: 404 });
    if (order.status === 'REFUNDED' || order.refund?.status === 'PENDING' || order.refund?.status === 'REFUNDED') {
        throw Object.assign(new Error('Orders with a pending or completed refund cannot be changed here'), { status: 409 });
    }
    return prisma.order.update({
        where: { id },
        data: { status },
        include: { refund: true, units: { include: { product: true, variation: { include: { listing: true } } } } }
    });
}

export async function requestMockRefundByExternalId({ externalOrderId, platform }) {
    return prisma.$transaction(async tx => {
        const order = await tx.order.findUnique({
            where: { externalOrderId },
            include: { refund: true, units: true }
        });

        if (!order) throw Object.assign(new Error('Order not found'), { status: 404 });
        if (order.channel !== platform) {
            throw Object.assign(new Error('This order belongs to another platform'), { status: 409 });
        }
        if (order.refund?.status === 'PENDING' || order.refund?.status === 'REFUNDED') {
            const existing = await tx.order.findUnique({
                where: { id: order.id },
                include: { refund: true, units: { include: { product: true, variation: { include: { listing: true } } } } }
            });
            return { ...existing, alreadyRequested: true };
        }
        if (order.refund) {
            await tx.refund.update({
                where: { id: order.refund.id },
                data: { status: 'PENDING', previousOrderStatus: order.status, buyerRefundAmount: 0, providerCreditUsd: 0 }
            });
        } else {
            await tx.refund.create({
                data: {
                    orderId: order.id,
                    buyerRefundAmount: 0,
                    providerCreditUsd: 0,
                    exchangeRate: order.units[0]?.exchangeRate ?? 4,
                    status: 'PENDING',
                    previousOrderStatus: order.status
                }
            });
        }
        await tx.order.update({
            where: { id: order.id },
            data: { status: 'REFUND_PENDING' }
        });

        const updated = await tx.order.findUnique({
            where: { id: order.id },
            include: { refund: true, units: { include: { product: true, variation: { include: { listing: true } } } } }
        });
        return { ...updated, alreadyRequested: false };
    });
}
