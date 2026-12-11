import express from 'express';
import { productController } from '../controllers/productController';
import { verifyToken, optionalVerifyToken, checkRole } from '../middleware/auth';
import { cacheProducts } from '../utils/cache';

const router = express.Router();

router.get('/', optionalVerifyToken, cacheProducts(300), productController.getAllProducts);
router.get('/deals', optionalVerifyToken, cacheProducts(300), productController.getDeals);
router.post('/cart/pairings', optionalVerifyToken, productController.getCartPairings);
router.get('/:id/pairings', optionalVerifyToken, productController.getProductPairings);
router.get('/:id', optionalVerifyToken, cacheProducts(300), productController.getProductById);

router.post('/', verifyToken, checkRole(['ADMIN']), productController.createProduct);
router.put('/:id', verifyToken, checkRole(['ADMIN']), productController.updateProduct);
router.delete('/:id', verifyToken, checkRole(['ADMIN']), productController.deleteProduct);

export default router;
