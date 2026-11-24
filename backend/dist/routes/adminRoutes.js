"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const adminController_1 = require("../controllers/adminController");
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// Apply auth middleware to all admin routes
router.use(auth_1.verifyToken);
router.use((0, auth_1.checkRole)(['ADMIN']));
// Dashboard metrics & Business Intelligence
router.get('/dashboard', adminController_1.adminController.getDashboardStats);
router.get('/analytics', adminController_1.adminController.getAnalytics);
// Orders
router.get('/orders', adminController_1.adminController.getAllOrders);
// Users Management
router.get('/users', adminController_1.adminController.getAllUsers);
router.patch('/users/:id/verify', adminController_1.adminController.toggleUserVerification);
// Inventory
router.get('/inventory', adminController_1.adminController.getInventory);
router.put('/inventory/:productId', adminController_1.adminController.updateInventory);
// Delivery Management
router.get('/delivery-partners', adminController_1.adminController.getDeliveryPartners);
router.post('/orders/:id/assign', adminController_1.adminController.assignDeliveryPartner);
// AI Generation
router.post('/seed-ai-data', adminController_1.adminController.seedAiData);
// State Excise Compliance
router.get('/compliance/policies', adminController_1.adminController.getStatePolicies);
router.patch('/compliance/policies/:id', adminController_1.adminController.updateStatePolicy);
router.get('/compliance/dry-days', adminController_1.adminController.getDryDays);
router.post('/compliance/dry-days', adminController_1.adminController.createDryDay);
router.delete('/compliance/dry-days/:id', adminController_1.adminController.deleteDryDay);
// Platform Audit Logs
router.get('/audit-logs', adminController_1.adminController.getAuditLogs);
exports.default = router;
