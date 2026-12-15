import prisma from '../../config/database.js';
import { pushPrice } from '../../integrations/marketplace/marketplace.pricing.js';

export async function findAll() {
    return prisma.listing.findMany({
        where: { isActive: true },
        include: {
            variations: {
                where: { isActive: true, product: { isActive: true } },
                include: { product: true },
                orderBy: { days: 'asc' }
            }
        },
        orderBy: [{ platform: 'asc' }, { country: 'asc' }, { id: 'asc' }]
    });
}

export async function changePrice(id, price, validate) {
    return prisma.$transaction(async tx => {
        const variation = await tx.listingVariation.findUnique({
            where: { id },
            include: { listing: { include: { variations: { where: { isActive: true } } } } }
        });
        if (!variation || !variation.isActive || !variation.listing.isActive) {
            throw Object.assign(new Error('Variation not found'), { status: 404 });
        }
        validate(variation);
        const updated = await tx.listingVariation.update({ where: { id }, data: { overridePrice: price } });
        await pushPrice(tx, updated.platform, id,
            variation.overridePrice ?? variation.defaultPrice,
            updated.overridePrice ?? updated.defaultPrice);
        return updated;
    });
}


export async function updateListing(id, planName) {
    const listing = await prisma.listing.findFirst({ where: { id, isActive: true } });
    if (!listing) throw Object.assign(new Error('Listing not found'), { status: 404 });

    return prisma.listing.update({ where: { id }, data: { planName } });
}
