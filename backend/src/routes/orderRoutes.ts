import express from 'express';
import { orderController } from '../controllers/orderController';
import { verifyToken, optionalVerifyToken, checkRole } from '../middleware/auth';
import { enforceExciseCompliance } from '../middleware/exciseMiddleware';

const router = express.Router();

router.post('/preview', optionalVerifyToken, orderController.previewOrder);
router.post('/', verifyToken, enforceExciseCompliance, orderController.createOrder);
router.get('/:id/invoice', verifyToken, orderController.downloadInvoice);
router.get('/:id', verifyToken, orderController.getOrderById);
router.get('/user/:userId', verifyToken, orderController.getUserOrders);
router.put('/:id/status', verifyToken, checkRole(['ADMIN', 'DELIVERY_PARTNER']), orderController.updateOrderStatus);

export default router;
