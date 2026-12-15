import * as configRepository from './config.prisma.js';
import { groupListings } from '../listings/listing.grouping.js';

const platforms = ['WEB', 'SP', 'LZ'];

export async function getConfig() {
    const configs = await configRepository.getConfig();
    return platforms.map(platform => configs.find(c => c.platform === platform) ?? {
        platform, markup: 1.5, exchangeRate: 4, commissionPercent: 0
    });
}

export async function saveAndGroup(configs) {
    if (!Array.isArray(configs) || configs.length !== 3 ||
        !platforms.every(platform => configs.filter(c => c.platform === platform).length === 1)) {
        throw Object.assign(new Error('Settings for WEB, SP and LZ are required'), { status: 400 });
    }

    const settings = configs.map(config => {
        const markup = Number(config.markup);
        const exchangeRate = Number(config.exchangeRate);
        const commissionPercent = Number(config.commissionPercent);
        if (!Number.isFinite(markup) || markup <= 0 || !Number.isFinite(exchangeRate) || exchangeRate <= 0 ||
            !Number.isFinite(commissionPercent) || commissionPercent < 0 || commissionPercent > 100) {
            throw Object.assign(new Error('Enter positive markup and exchange rate, and commission from 0 to 100%'), { status: 400 });
        }
        return { platform: config.platform, markup, exchangeRate, commissionPercent };
    });

    return configRepository.saveAndGroup(settings, (products, configs, variations) => {
        if (!products.length) {
            throw Object.assign(new Error('Import provider products first'), { status: 400 });
        }
        try {
            return groupListings(products, configs, variations);
        } catch (error) {
            error.status = 400;
            throw error;
        }
    });
}
