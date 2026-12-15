// We have no live marketplace credentials for the assessment.
// Store mock requests so changes are visible and can be audited.
export async function pushPrice(tx, platform, variationId, previousPrice, nextPrice) {
    if (platform === 'WEB' || Number(previousPrice) === Number(nextPrice)) return;

    await tx.marketplacePriceUpdate.create({
        data: { platform, variationId, price: nextPrice, status: 'MOCK_SENT' }
    });
}
