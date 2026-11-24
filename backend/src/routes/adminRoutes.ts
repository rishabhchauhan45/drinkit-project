import express from 'express';
import { adminController } from '../controllers/adminController';
import { verifyToken, checkRole } from '../middleware/auth';

const router = express.Router();

// Apply auth middleware to all admin routes
router.use(verifyToken);
router.use(checkRole(['ADMIN']));

// Dashboard metrics & Business Intelligence
router.get('/dashboard', adminController.getDashboardStats);
router.get('/analytics', adminController.getAnalytics);

// Orders
router.get('/orders', adminController.getAllOrders);

// Users Management
router.get('/users', adminController.getAllUsers);
router.patch('/users/:id/verify', adminController.toggleUserVerification);

// Inventory
router.get('/inventory', adminController.getInventory);
router.put('/inventory/:productId', adminController.updateInventory);

// Delivery Management
router.get('/delivery-partners', adminController.getDeliveryPartners);
router.post('/orders/:id/assign', adminController.assignDeliveryPartner);

// AI Generation
router.post('/seed-ai-data', adminController.seedAiData);

// State Excise Compliance
router.get('/compliance/policies', adminController.getStatePolicies);
router.patch('/compliance/policies/:id', adminController.updateStatePolicy);
router.get('/compliance/dry-days', adminController.getDryDays);
router.post('/compliance/dry-days', adminController.createDryDay);
router.delete('/compliance/dry-days/:id', adminController.deleteDryDay);

// Platform Audit Logs
router.get('/audit-logs', adminController.getAuditLogs);

export default router;
