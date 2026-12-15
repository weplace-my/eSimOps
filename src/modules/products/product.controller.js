import * as productService from './product.service.js';

export async function getProducts(req, res, next) {
    try {
        const products = await productService.getProducts();

        res.status(200).json(products);
    } catch (error) {
        next(error);
    }
}

export async function getProduct(req, res, next) {
    try {
        const id = Number(req.params.id);
        const product = await productService.getProduct(id);

        if (!product) {
            return res.status(404).json({
                message: 'Product not found'
            });
        }

        res.status(200).json(product);
    } catch (error) {
        next(error);
    }
}

export async function createProduct(req, res, next) {
    try {
        const product = await productService.createProduct(req.body);

        res.status(201).json(product);
    } catch (error) {
        next(error);
    }
}

export async function updateProduct(req, res, next) {
    try {
        const id = Number(req.params.id);
        const product = await productService.updateProduct(id, req.body);

        res.status(200).json(product);
    } catch (error) {
        next(error);
    }
}

export async function deleteProduct(req, res, next) {
    try {
        const id = Number(req.params.id);

        await productService.deleteProduct(id);

        res.status(204).send();
    } catch (error) {
        next(error);
    }
}

export async function importProducts(req, res, next) {
    if (!req.file) {
        return res.status(400).json({ message: 'Please select a file' });
    }

    try {
        const result = await productService.importProducts(req.file);
        res.status(200).json(result);
    } catch (error) {
        if (error.status === 400) {
            return res.status(400).json({ message: error.message });
        }

        next(error);
    }
}
