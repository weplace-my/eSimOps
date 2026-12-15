import * as repository from './refund.repository.js';

export async function getRefunds() {
    return (await repository.findRefunds()).map(withProviderCreditMyr);
}

export async function updateRefund(idValue, input = {}) {
    const id = Number(idValue);
    if (!Number.isInteger(id) || id < 1) throw Object.assign(new Error('Choose a valid refund'), { status: 400 });
    const status = input.status;
    if (!['PENDING', 'REFUNDED', 'REJECTED'].includes(status)) {
        throw Object.assign(new Error('Choose Pending, Refunded, or Rejected'), { status: 400 });
    }
    return withProviderCreditMyr(await repository.updateRefund(id, {
        status,
        buyerRefundAmount: parseAmount(input.buyerRefundAmount, 'buyer give-back'),
        providerCreditMyr: parseAmount(input.providerCreditMyr, 'provider credit')
    }));
}

function withProviderCreditMyr(refund) {
    const rate = Number(refund.exchangeRate || 4);
    return {
        ...refund,
        providerCreditMyr: (Number(refund.providerCreditUsd || 0) * rate).toFixed(2)
    };
}

function parseAmount(value, label) {
    const amount = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : '';
    if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(amount)) {
        throw Object.assign(new Error(`Enter a valid ${label} amount (0 or more, up to 2 decimals)`), { status: 400 });
    }
    return amount;
}
