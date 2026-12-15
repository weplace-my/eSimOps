import { Prisma } from '@prisma/client';

export const platformRules = {
    WEB: { maxSkus: Infinity, maxPriceRatio: Infinity },
    SP: { maxSkus: 50, maxPriceRatio: 7 },
    LZ: { maxSkus: 60, maxPriceRatio: Infinity }
};

export const countries = {
    CN: 'China',
    TH: 'Thailand',
    SG: 'Singapore',
    VN: 'Vietnam',
    'HK+MO': 'Hong Kong & Macau'
};

// Use integer cents when checking price limits.
export function toCents(value) {
    return new Prisma.Decimal(value).mul(100).toDecimalPlaces(0).toNumber();
}

export function calculatePrice(cost, markup, exchangeRate) {
    return new Prisma.Decimal(cost).mul(markup).mul(exchangeRate)
        .toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP).toFixed(2);
}

function getData(product) {
    if (product.productType === 'DAILY_PACK') {
        return product.highSpeed || 'Unlimited';
    }

    if (product.dataTotal == null || !product.dataUnit) {
        throw new Error('Missing data allowance: ' + product.productCode);
    }

    return product.dataTotal + product.dataUnit;
}

function compareData(a, b) {
    const amount = x => Number.parseFloat(x) || Infinity;
    return amount(a) === amount(b) ? a.localeCompare(b) : amount(a) - amount(b);
}

// Try splitting the data/days grid into smaller rectangles.
// Keep the split that needs the fewest listings. Every rectangle has real products
// at every combination of data allowance and days.
function splitGrid(products, rules) {
    const dataOptions = [...new Set(products.map(p => p.dataAllowance))].sort(compareData);
    const days = [...new Set(products.map(p => p.days))].sort((a, b) => a - b);
    const grid = new Map();

    for (const product of products) {
        const key = product.dataAllowance + '/' + product.days;
        if (grid.has(key)) throw new Error('Duplicate data and days combination: ' + product.productCode);
        grid.set(key, product);
    }

    const saved = new Map();

    function split(rowStart, rowEnd, colStart, colEnd) {
        const key = [rowStart, rowEnd, colStart, colEnd].join(':');
        if (saved.has(key)) return saved.get(key);

        const items = [];
        const rowCount = rowEnd - rowStart;
        const colCount = colEnd - colStart;

        for (const data of dataOptions.slice(rowStart, rowEnd)) {
            for (const day of days.slice(colStart, colEnd)) {
                const item = grid.get(data + '/' + day);
                if (item) items.push(item);
            }
        }

        if (!items.length) return [];

        const prices = items.map(item => toCents(item.overridePrice ?? item.defaultPrice));
        const validPrice = Math.max(...prices) <= Math.min(...prices) * rules.maxPriceRatio;
        if (items.length === rowCount * colCount && items.length <= rules.maxSkus && validPrice) {
            saved.set(key, [items]);
            return [items];
        }

        let best = null;
        function consider(groups) {
            if (!best || groups.length < best.length) best = groups;
        }

        for (let row = rowStart + 1; row < rowEnd; row++) {
            consider([...split(rowStart, row, colStart, colEnd), ...split(row, rowEnd, colStart, colEnd)]);
        }
        for (let col = colStart + 1; col < colEnd; col++) {
            consider([...split(rowStart, rowEnd, colStart, col), ...split(rowStart, rowEnd, col, colEnd)]);
        }

        if (!best) throw new Error('Unable to group product: ' + items[0].productCode);
        saved.set(key, best);
        return best;
    }

    return split(0, dataOptions.length, 0, days.length);
}

export function groupListings(products, configs, existingVariations = []) {
    const overrides = new Map(existingVariations.map(v => [v.platform + ':' + v.productId, v.overridePrice]));
    const listings = [];

    for (const config of configs) {
        const groups = new Map();

        for (const product of products) {
            const country = [...JSON.parse(product.countryCodes)].sort().join('+');
            const key = country + ':' + product.productType;
            const defaultPrice = calculatePrice(product.netPrice, config.markup, config.exchangeRate);
            const overridePrice = overrides.get(config.platform + ':' + product.id) ?? null;

            if (toCents(defaultPrice) <= 0 || toCents(overridePrice ?? defaultPrice) <= 0) {
                throw new Error('Selling price must be positive: ' + product.productCode);
            }

            const item = {
                productId: product.id,
                productCode: product.productCode,
                dataAllowance: getData(product),
                days: product.usagePeriod,
                defaultPrice,
                overridePrice
            };

            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(item);
        }

        for (const [key, items] of groups) {
            const [country, productType] = key.split(':');
            for (const variations of splitGrid(items, platformRules[config.platform])) {
                const data = [...new Set(variations.map(v => v.dataAllowance))];
                const days = [...new Set(variations.map(v => v.days))].sort((a, b) => a - b);
                const type = productType === 'DAILY_PACK' ? 'Daily eSIM' : 'Data Plan';
                listings.push({
                    // Same set of products means the same listing after regrouping.
                    groupKey: JSON.stringify([config.platform, country, productType, data, days]),
                    planName: (countries[country] || country) + ' ' + type + ' · ' + data.join('/') +
                        ' · ' + (days.length === 1 ? days[0] : days[0] + '–' + days.at(-1)) + ' days',
                    platform: config.platform,
                    country,
                    productType,
                    variations
                });
            }
        }
    }

    return listings;
}
