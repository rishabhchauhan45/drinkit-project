"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const productController_1 = require("../controllers/productController");
const auth_1 = require("../middleware/auth");
const cache_1 = require("../utils/cache");
const router = express_1.default.Router();
router.get('/', auth_1.optionalVerifyToken, (0, cache_1.cacheProducts)(300), productController_1.productController.getAllProducts);
router.get('/deals', auth_1.optionalVerifyToken, (0, cache_1.cacheProducts)(300), productController_1.productController.getDeals);
router.post('/cart/pairings', auth_1.optionalVerifyToken, productController_1.productController.getCartPairings);
router.get('/:id/pairings', auth_1.optionalVerifyToken, productController_1.productController.getProductPairings);
router.get('/:id', auth_1.optionalVerifyToken, (0, cache_1.cacheProducts)(300), productController_1.productController.getProductById);
router.post('/', auth_1.verifyToken, (0, auth_1.checkRole)(['ADMIN']), productController_1.productController.createProduct);
router.put('/:id', auth_1.verifyToken, (0, auth_1.checkRole)(['ADMIN']), productController_1.productController.updateProduct);
router.delete('/:id', auth_1.verifyToken, (0, auth_1.checkRole)(['ADMIN']), productController_1.productController.deleteProduct);
exports.default = router;
