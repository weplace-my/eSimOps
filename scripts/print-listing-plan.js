import fs from 'node:fs';
import { groupListings } from '../src/modules/listings/listing.grouping.js';

const providerFile = new URL('../data/provider-products.json', import.meta.url);
const rawProducts = JSON.parse(fs.readFileSync(providerFile, 'utf8')).data?.list;
if (!Array.isArray(rawProducts) || rawProducts.length === 0) {
    throw new Error('No provider products found in data/provider-products.json');
}

const products = rawProducts.map((product, index) => ({
    ...product,
    id: index + 1,
    countryCodes: JSON.stringify(product.countryCodeList)
}));
const configs = ['WEB', 'SP', 'LZ'].map(platform => ({
    platform,
    markup: 1.5,
    exchangeRate: 4
}));
const listings = groupListings(products, configs);

console.log('| Platform | Listing | Variation tiers | SKUs | Price range (RM) | Highest / lowest |');
console.log('|---|---|---|---:|---:|---:|');
for (const listing of listings) {
    const data = [...new Set(listing.variations.map(item => item.dataAllowance))];
    const days = [...new Set(listing.variations.map(item => item.days))].sort((a, b) => a - b);
    const prices = listing.variations.map(item => Number(item.defaultPrice));
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const ratio = maxPrice / minPrice;
    const dataTier = data.join(', ');
    const dayTier = days.join(', ');
    const tiers = `Data: ${dataTier}<br>Days: ${dayTier}`;
    const listingName = listing.planName.replaceAll('|', '\\|');
    console.log(`| ${listing.platform} | ${listingName} | ${tiers} | ${listing.variations.length} | ${minPrice.toFixed(2)}–${maxPrice.toFixed(2)} | ${ratio.toFixed(2)}× |`);
}

console.log(`\nTotal listings: ${listings.length}`);
for (const platform of ['WEB', 'SP', 'LZ']) {
    const platformListings = listings.filter(listing => listing.platform === platform);
    const skuCount = platformListings.reduce((sum, listing) => sum + listing.variations.length, 0);
    console.log(`${platform}: ${platformListings.length} listings, ${skuCount} variations`);
}
console.log('Pricing shown uses markup 1.50 and USD→MYR rate 4.00.');
