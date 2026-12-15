import * as productRepository from './product.prisma.js';
import path from 'node:path';
import { parse } from 'csv-parse/sync';

export async function getProducts() {
    return productRepository.findAll();
}

export async function getProduct(id) {
    return productRepository.findById(id);
}

export async function createProduct(data) {
    return productRepository.create(data);
}

export async function updateProduct(id, data) {
    return productRepository.update(id, data);
}

export async function deleteProduct(id) {
    return productRepository.remove(id);
}

export async function importProducts(file) {
    const extension = path.extname(file.originalname).toLowerCase();
    const content = file.buffer.toString('utf8');
    let products;

    try {
        if (extension === '.csv') {
            products = parse(content, {
                columns: true,
                skip_empty_lines: true,
                trim: true,
                bom: true
            });
        } else if (extension === '.json') {
            products = JSON.parse(content).data?.list;
        } else {
            throw new Error('Please select a CSV or JSON file');
        }

        if (!Array.isArray(products) || products.length === 0) {
            throw new Error('No products found in this file');
        }

        products = products.map(mapProviderProduct);
    } catch (error) {
        error.status = 400;
        throw error;
    }

    await productRepository.importMany(products);

    return {
        message: 'Import completed',
        total: products.length
    };
}

function mapProviderProduct(product) {
    let countryCodes = product.countryCodeList;

    if (typeof countryCodes === 'string') {
        countryCodes = countryCodes.split('|');
    }

    if (!product.productCode || !product.productName ||
        !['DAILY_PACK', 'DATA_PACK'].includes(product.productType) ||
        !product.activeType || !Array.isArray(countryCodes) ||
        !countryCodes.length || countryCodes.some(code => typeof code !== 'string' || !code.trim())) {
        throw new Error('Product has missing or invalid details');
    }

    const netPrice = Number(product.netPrice);
    const usagePeriod = Number(product.usagePeriod);
    const validityPeriod = Number(product.validityPeriod);
    const dataTotal = product.dataTotal == null || product.dataTotal === ''
        ? null : Number(product.dataTotal);

    if (product.netPrice == null || product.netPrice === '' ||
        !Number.isFinite(netPrice) || netPrice < 0 ||
        !Number.isInteger(usagePeriod) || usagePeriod <= 0 ||
        !Number.isInteger(validityPeriod) || validityPeriod <= 0 ||
        (dataTotal !== null && (!Number.isInteger(dataTotal) || dataTotal < 0))) {
        throw new Error('Invalid price, days or data amount for ' + product.productCode);
    }

    return {
        productCode: product.productCode,
        productName: product.productName,
        productType: product.productType,
        countryCodes: JSON.stringify(countryCodes),
        netPrice,
        usagePeriod,
        validityPeriod,
        highSpeed: product.highSpeed || null,
        dataTotal,
        dataUnit: product.dataUnit || null,
        activeType: product.activeType,
        isActive: true
    };
}
