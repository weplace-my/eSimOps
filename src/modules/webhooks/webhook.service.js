import * as orderService from '../orders/order.service.js';

const supportedPlatforms = new Set(['WEB', 'LZ', 'SP']);

export async function receiveMockEvent(event, endpointPlatform = null) {
    if (!event || event.source !== 'MOCK_MARKETPLACE') {
        throw Object.assign(new Error('Unsupported mock webhook event'), { status: 400 });
    }

    const data = event.data || {};
    const platform = endpointPlatform || data.platform;
    if (!supportedPlatforms.has(platform) || (data.platform && data.platform !== platform)) {
        throw Object.assign(new Error('The event platform does not match this webhook endpoint'), { status: 400 });
    }

    let order;
    let duplicate = false;

    if (event.event === 'ORDER_CREATED') {
        // Convert the sample provider event into the app's normal order input.
        order = data.externalOrderId
            ? await orderService.findOrderByExternalId(data.externalOrderId)
            : null;
        if (order && order.channel !== platform) {
            throw Object.assign(new Error('This order reference belongs to another platform'), { status: 409 });
        }
        if (order) duplicate = true;
        else order = await orderService.createMockOrder({ ...data, platform });
    } else if (event.event === 'REFUND_REQUESTED') {
        order = await orderService.requestMockRefund(data.externalOrderId, platform);
        duplicate = order.alreadyRequested === true;
    } else {
        throw Object.assign(new Error('Unsupported mock webhook event'), { status: 400 });
    }

    return {
        received: true,
        event: event.event,
        duplicate,
        order
    };
}
