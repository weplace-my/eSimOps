import prisma from '../../config/database.js';
import { pushPrice } from '../../integrations/marketplace/marketplace.pricing.js';

export async function getConfig() {
    return prisma.platformConfig.findMany({ orderBy: { platform: 'asc' } });
}

// Save settings and grouped listings together, so a failed grouping changes nothing.
export async function saveAndGroup(configs, buildGroups) {
    return prisma.$transaction(async tx => {
        const products = await tx.product.findMany({ where: { isActive: true }, orderBy: { id: 'asc' } });
        const oldVariations = await tx.listingVariation.findMany();
        const listings = buildGroups(products, configs, oldVariations);
        const oldByProduct = new Map(oldVariations.map(v => [v.platform + ':' + v.productId, v]));

        for (const config of configs) {
            await tx.platformConfig.upsert({
                where: { platform: config.platform },
                create: config,
                update: config
            });
        }

        // Retire old groups instead of deleting them. A future order can still refer to them.
        await tx.listing.updateMany({ data: { isActive: false } });
        await tx.listingVariation.updateMany({ data: { isActive: false } });

        for (const entry of listings) {
            const { variations, ...details } = entry;
            const listing = await tx.listing.upsert({
                where: { groupKey: details.groupKey },
                create: { ...details, isActive: true },
                update: { isActive: true }
            });

            for (const variation of variations) {
                const data = {
                    listingId: listing.id,
                    productId: variation.productId,
                    platform: listing.platform,
                    dataAllowance: variation.dataAllowance,
                    days: variation.days,
                    defaultPrice: variation.defaultPrice,
                    overridePrice: variation.overridePrice,
                    isActive: true
                };
                const saved = await tx.listingVariation.upsert({
                    where: { platform_productId: { platform: data.platform, productId: data.productId } },
                    create: data,
                    update: data
                });
                const previous = oldByProduct.get(data.platform + ':' + data.productId);
                if (previous?.isActive) {
                    await pushPrice(tx, data.platform, saved.id,
                        previous.overridePrice ?? previous.defaultPrice,
                        saved.overridePrice ?? saved.defaultPrice);
                }
            }
        }

        return {
            products: products.length,
            listings: listings.length,
            variations: listings.reduce((sum, l) => sum + l.variations.length, 0),
            platforms: configs.map(c => ({
                platform: c.platform,
                listings: listings.filter(l => l.platform === c.platform).length,
                variations: listings.filter(l => l.platform === c.platform).reduce((sum, l) => sum + l.variations.length, 0)
            }))
        };
    }, { timeout: 30000 });
}
