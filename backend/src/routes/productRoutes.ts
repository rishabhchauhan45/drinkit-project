import express from 'express';
import { productController } from '../controllers/productController';
import { verifyToken, checkRole } from '../middleware/auth';
import { cacheProducts } from '../utils/cache';

const router = express.Router();

router.get('/', cacheProducts(300), productController.getAllProducts);
router.get('/deals', cacheProducts(300), productController.getDeals);
router.post('/cart/pairings', productController.getCartPairings);
router.get('/:id/pairings', productController.getProductPairings);
router.get('/:id', cacheProducts(300), productController.getProductById);

router.post('/', verifyToken, checkRole(['ADMIN']), productController.createProduct);
router.put('/:id', verifyToken, checkRole(['ADMIN']), productController.updateProduct);
router.delete('/:id', verifyToken, checkRole(['ADMIN']), productController.deleteProduct);

export default router;
