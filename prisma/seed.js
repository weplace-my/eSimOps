import fs from 'node:fs/promises';
import { importProducts } from '../src/modules/products/product.service.js';
import { getConfig, saveAndGroup } from '../src/modules/config/config.service.js';
import prisma from '../src/config/database.js';

try {
    const buffer = await fs.readFile(new URL('../data/provider-products.json', import.meta.url));
    await importProducts({ originalname: 'provider-products.json', buffer });
    const result = await saveAndGroup(await getConfig());
    console.log(result);
} finally {
    await prisma.$disconnect();
}
