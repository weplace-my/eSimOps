import * as listingRepository from './listing.prisma.js';
import { platformRules, toCents } from './listing.grouping.js';

export async function getListings() {
    const listings = await listingRepository.findAll();

    return listings.filter(listing => listing.variations.length).map(listing => {
        const variations = listing.variations.map(v => ({
            ...v,
            sellingPrice: v.overridePrice ?? v.defaultPrice
        }));
        const prices = variations.map(v => toCents(v.sellingPrice));
        const min = Math.min(...prices);
        return {
            ...listing,
            variations,
            skuCount: variations.length,
            minPrice: (min / 100).toFixed(2),
            maxPrice: (Math.max(...prices) / 100).toFixed(2)
        };
    });
}

export async function updatePrice(id, price) {
    if (!Number.isInteger(id) || id <= 0 ||
        (price !== null && (price === '' || price == null || !Number.isFinite(Number(price)) || toCents(price) <= 0))) {
        throw Object.assign(new Error('Enter a positive price or leave it blank to use the default'), { status: 400 });
    }

    const overridePrice = price === null ? null : (toCents(price) / 100).toFixed(2);

    return listingRepository.changePrice(id, overridePrice, variation => {
        const prices = variation.listing.variations.map(v => toCents(
            v.id === id ? overridePrice ?? v.defaultPrice : v.overridePrice ?? v.defaultPrice
        ));
        const limit = platformRules[variation.platform].maxPriceRatio;

        if (Math.max(...prices) > Math.min(...prices) * limit) {
            throw Object.assign(new Error('Shopee listing price ratio cannot exceed 7×'), { status: 400 });
        }
    });
}


export async function updateListing(id, planName) {
    if (!Number.isInteger(id) || id <= 0 || typeof planName !== 'string' ||
        !planName.trim() || planName.trim().length > 200) {
        throw Object.assign(new Error('Enter a valid plan name (up to 200 characters)'), { status: 400 });
    }

    return listingRepository.updateListing(id, planName.trim());
}
