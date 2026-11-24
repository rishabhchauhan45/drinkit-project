"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const authController_1 = require("../controllers/authController");
const aadhaarController_1 = require("../controllers/aadhaarController");
const auth_1 = require("../middleware/auth");
const rateLimiter_1 = require("../middleware/rateLimiter");
const router = express_1.default.Router();
router.post('/register', rateLimiter_1.authLimiter, authController_1.authController.register);
router.post('/login', rateLimiter_1.authLimiter, authController_1.authController.login);
router.post('/refresh', authController_1.authController.refresh);
router.post('/logout', authController_1.authController.logout);
router.get('/profile', auth_1.verifyToken, authController_1.authController.getProfile);
// Aadhaar e-KYC Age Verification (21+ State Excise Compliance)
router.post('/aadhaar/send-otp', auth_1.verifyToken, aadhaarController_1.aadhaarController.sendOtp);
router.post('/aadhaar/verify-otp', auth_1.verifyToken, aadhaarController_1.aadhaarController.verifyOtp);
exports.default = router;
