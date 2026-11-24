import express from 'express';
import { authController } from '../controllers/authController';
import { aadhaarController } from '../controllers/aadhaarController';
import { verifyToken } from '../middleware/auth';
import { authLimiter } from '../middleware/rateLimiter';

const router = express.Router();

router.post('/register', authLimiter, authController.register);
router.post('/login', authLimiter, authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.get('/profile', verifyToken, authController.getProfile);

// Aadhaar e-KYC Age Verification (21+ State Excise Compliance)
router.post('/aadhaar/send-otp', verifyToken, aadhaarController.sendOtp);
router.post('/aadhaar/verify-otp', verifyToken, aadhaarController.verifyOtp);

export default router;
