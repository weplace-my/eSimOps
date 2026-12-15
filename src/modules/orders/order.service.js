import * as orderRepository from './order.prisma.js';

export async function createMockOrder(input) {
    const rawItems = Array.isArray(input.items)
        ? input.items
        : [{ variationId: input.variationId, quantity: input.quantity }];
    const buyerName = typeof input.buyerName === 'string' ? input.buyerName.trim() : '';
    const buyerEmail = typeof input.buyerEmail === 'string' ? input.buyerEmail.trim() : '';
    const externalOrderId = typeof input.externalOrderId === 'string' ? input.externalOrderId.trim() : '';
    const platform = typeof input.platform === 'string' ? input.platform.trim() : '';
    const mockProviderResult = input.mockProviderResult || 'SUCCESS';

    if (!rawItems.length || rawItems.length > 20) throw Object.assign(new Error('Choose between 1 and 20 different items'), { status: 400 });
    const mergedItems = new Map();
    for (const item of rawItems) {
        const variationId = Number(item.variationId);
        const quantity = Number(item.quantity);
        if (!Number.isInteger(variationId) || variationId <= 0) throw Object.assign(new Error('Choose a valid item'), { status: 400 });
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) throw Object.assign(new Error('Each item quantity must be between 1 and 10'), { status: 400 });
        mergedItems.set(variationId, (mergedItems.get(variationId) || 0) + quantity);
    }
    if ([...mergedItems.values()].some(quantity => quantity > 10)) {
        throw Object.assign(new Error('Each item quantity must be 10 or less'), { status: 400 });
    }
    const items = [...mergedItems].map(([variationId, quantity]) => ({ variationId, quantity }));
    if (items.reduce((sum, item) => sum + item.quantity, 0) > 50) {
        throw Object.assign(new Error('An order can contain up to 50 eSIM units'), { status: 400 });
    }
    if (!buyerName || buyerName.length > 120) throw Object.assign(new Error('Enter a buyer name'), { status: 400 });
    if (buyerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) throw Object.assign(new Error('Enter a valid email address'), { status: 400 });
    if (!externalOrderId || externalOrderId.length > 100) throw Object.assign(new Error('A unique order reference is required'), { status: 400 });
    if (!['WEB', 'SP', 'LZ'].includes(platform)) throw Object.assign(new Error('Choose a valid platform'), { status: 400 });
    if (!['SUCCESS', 'FAILED'].includes(mockProviderResult)) throw Object.assign(new Error('Choose a valid mock provider result'), { status: 400 });

    const order = await orderRepository.createMockOrder({ items, buyerName, buyerEmail, externalOrderId, platform, mockProviderResult });
    return {
        ...order,
        demo: true,
        message: mockProviderResult === 'FAILED'
            ? 'Mock provider purchase failed. eSIM delivery is unavailable.'
            : 'Mock provider purchase succeeded. eSIM delivery is pending.'
    };
}

export async function getOrders() {
    const orders = await orderRepository.findOrders();
    return orders.map(order => {
        const profit = calculateProfit(order);
        const units = order.units.map(({ activationCode, lpaString, ...unit }) => ({ ...unit, hasQr: Boolean(lpaString) }));
        return { ...order, units, profit };
    });
}

export async function updateOrderStatus(idValue, status) {
    const id = Number(idValue);
    if (!Number.isInteger(id) || id < 1) throw Object.assign(new Error('Choose a valid order'), { status: 400 });
    if (!['PENDING', 'COMPLETED', 'FAILED'].includes(status)) {
        throw Object.assign(new Error('Choose Pending, Completed, or Failed'), { status: 400 });
    }
    return orderRepository.updateOrderStatus(id, status);
}

export async function findOrderByExternalId(externalOrderId) {
    return orderRepository.findOrderByExternalId(externalOrderId);
}

export async function requestMockRefund(externalOrderId, platform) {
    externalOrderId = typeof externalOrderId === 'string' ? externalOrderId.trim() : '';
    if (!externalOrderId || externalOrderId.length > 100) {
        throw Object.assign(new Error('Choose a valid order reference'), { status: 400 });
    }
    if (!['WEB', 'SP', 'LZ'].includes(platform)) throw Object.assign(new Error('Choose a valid platform'), { status: 400 });
    return orderRepository.requestMockRefundByExternalId({ externalOrderId, platform });
}

function calculateProfit(order) {
    const revenueMyr = Number(order.totalPrice);
    const finalizedRefund = order.refund?.status === 'REFUNDED';
    const buyerRefundMyr = finalizedRefund ? Number(order.refund?.buyerRefundAmount || 0) : 0;
    const providerCreditUsd = finalizedRefund ? Number(order.refund?.providerCreditUsd || 0) : 0;
    const providerCreditRate = Number(order.refund?.exchangeRate || order.units[0]?.exchangeRate || 4);
    const providerCreditMyr = providerCreditUsd * providerCreditRate;
    const commissionPercent = Number(order.commissionPercent || 0);
    const commissionMyr = revenueMyr * commissionPercent / 100;
    const billableUnits = order.units.filter(unit => unit.providerStatus !== 'FAILED');
    const providerCostUsd = billableUnits.reduce((total, unit) => total + Number(unit.costUsd), 0);
    const providerCostMyr = order.units.reduce(
        (total, unit) => total + (unit.providerStatus === 'FAILED' ? 0 : Number(unit.costUsd) * Number(unit.exchangeRate)), 0
    );

    return {
        amount: Math.round((revenueMyr - commissionMyr - buyerRefundMyr - providerCostMyr + providerCreditMyr + Number.EPSILON) * 100) / 100,
        currency: 'MYR',
        breakdown: {
            paidMyr: revenueMyr,
            costMyr: providerCostMyr,
            commissionPercent,
            commissionMyr,
            buyerRefundMyr,
            providerCreditMyr
        },
        details: `Mock ${order.channel} order total RM ${revenueMyr.toFixed(2)} - commission ${commissionPercent.toFixed(2)}% (RM ${commissionMyr.toFixed(2)}) - eSIM cost USD ${providerCostUsd.toFixed(2)} (converted using each unit's saved rate to RM ${providerCostMyr.toFixed(2)}) - buyer refund RM ${buyerRefundMyr.toFixed(2)} + provider credit RM ${providerCreditMyr.toFixed(2)}.`
    };
}
