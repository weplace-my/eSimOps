import { Router } from 'express';
import multer from 'multer';
import * as productController from './product.controller.js';

const router = Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }
});

router.get('/', productController.getProducts);
router.get('/:id', productController.getProduct);
router.post('/import', upload.single('file'), productController.importProducts);
router.post('/', productController.createProduct);
router.put('/:id', productController.updateProduct);
router.delete('/:id', productController.deleteProduct);

export default router;
