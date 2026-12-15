import prisma from '../../config/database.js';

export async function findAll() {
    return prisma.product.findMany({
        where: { isActive: true }
    });
}

export async function findById(id) {
    return prisma.product.findUnique({
        where: { id, isActive: true }
    });
}

export async function create(data) {
    return prisma.product.create({
        data
    });
}

export async function update(id, data) {
    return prisma.product.update({
        where: { id, isActive: true },
        data
    });
}

export async function remove(id) {
    return prisma.product.update({
        where: { id, isActive: true },
        data: { isActive: false }
    });
}

export async function importMany(products) {
    // Create new products and update products with the same provider code.
    return prisma.$transaction(
        products.map(product => prisma.product.upsert({
            where: { productCode: product.productCode },
            create: product,
            update: product
        }))
    );
}
