"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aadhaarController = exports.verifyAadhaarOtp = exports.sendAadhaarOtp = void 0;
const database_1 = require("../config/database");
const audit_1 = require("../utils/audit");
const smsService_1 = require("../utils/smsService");
const rlsContext_1 = require("../db/rlsContext");
// In-memory fallback map with auto-expiration for read-only or offline Redis
const inMemoryOtpStore = new Map();
setInterval(() => {
    const now = Date.now();
    for (const [k, v] of inMemoryOtpStore.entries()) {
        if (v.expiresAt <= now) {
            inMemoryOtpStore.delete(k);
        }
    }
}, 60 * 1000).unref();
function calculateExactAge(dobString) {
    const birthDate = new Date(dobString);
    if (isNaN(birthDate.getTime()))
        return -1;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
}
/**
 * POST /api/auth/aadhaar/send-otp
 * Generates and dispatches a 6-digit Aadhaar OTP to the user's Aadhaar-linked mobile
 */
const sendAadhaarOtp = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized. Please log in first.' });
        }
        const { aadhaarNumber, linkedMobile, dob } = req.body;
        if (!aadhaarNumber || !linkedMobile || !dob) {
            return res.status(400).json({
                success: false,
                message: 'Aadhaar number, linked mobile number, and Date of Birth are all required.'
            });
        }
        // 1. Strip spaces and validate 12 numeric digits
        const cleanAadhaar = String(aadhaarNumber).replace(/\s+/g, '');
        if (!/^\d{12}$/.test(cleanAadhaar)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid Aadhaar number. Must be exactly 12 numeric digits.'
            });
        }
        // 2. Strip non-digits and validate 10-digit Indian mobile
        const cleanMobile = String(linkedMobile).replace(/\D+/g, '').slice(-10);
        if (!/^\d{10}$/.test(cleanMobile)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid mobile number. Must be a valid 10-digit Indian mobile number.'
            });
        }
        // 3. Exact age calculation (Excise requirement: 21+)
        const age = calculateExactAge(dob);
        if (age < 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid Date of Birth provided.'
            });
        }
        if (age < 21) {
            return res.status(403).json({
                success: false,
                message: 'You must be at least 21 years old to order alcohol on DrinkIt.'
            });
        }
        // 4. Generate 6-digit OTP (random 6-digit if Twilio is configured, otherwise "123456")
        const twilioConfigured = (0, smsService_1.isTwilioConfigured)();
        const otp = twilioConfigured
            ? Math.floor(100000 + Math.random() * 900000).toString()
            : '123456';
        const aadhaarLast4 = cleanAadhaar.slice(-4);
        const redisKey = `kyc:aadhaar:${userId}`;
        const payload = {
            otp,
            age,
            aadhaarLast4,
            linkedMobile: cleanMobile,
            expiresAt: Date.now() + 300 * 1000 // 5 minutes
        };
        // Always save to in-memory fallback
        inMemoryOtpStore.set(redisKey, payload);
        // Attempt Redis write (safe catch if Redis is read-only)
        try {
            await database_1.redis.set(redisKey, JSON.stringify(payload), 'EX', 300);
        }
        catch (redisErr) {
            console.warn(`[AadhaarKYC] Redis set fallback: ${redisErr?.message}`);
        }
        // 5. Send OTP SMS via smsService (Twilio or console fallback)
        const smsResult = await (0, smsService_1.sendOtpSms)(cleanMobile, otp);
        return res.status(200).json({
            success: true,
            message: 'OTP sent to Aadhaar-linked mobile',
            maskedMobile: 'XXXXXX' + cleanMobile.slice(-4),
            smsProvider: smsResult.provider,
            ...(smsResult.provider === 'demo' ? { demoOtp: otp } : {})
        });
    }
    catch (error) {
        console.error('Send Aadhaar OTP Error:', error);
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to dispatch Aadhaar verification OTP'
        });
    }
};
exports.sendAadhaarOtp = sendAadhaarOtp;
/**
 * POST /api/auth/aadhaar/verify-otp
 * Validates OTP and persists KYC verification status to PostgreSQL
 */
const verifyAadhaarOtp = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized. Please log in first.' });
        }
        const { otp } = req.body;
        const cleanOtp = String(otp || '').trim();
        if (!/^\d{6}$/.test(cleanOtp)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid OTP format. Must be a 6-digit numeric code.'
            });
        }
        const redisKey = `kyc:aadhaar:${userId}`;
        let stored = null;
        // Check Redis first
        try {
            const raw = await database_1.redis.get(redisKey);
            if (raw) {
                stored = JSON.parse(raw);
            }
        }
        catch (redisErr) {
            console.warn(`[AadhaarKYC] Redis get fallback: ${redisErr?.message}`);
        }
        // Check In-Memory fallback
        if (!stored) {
            const mem = inMemoryOtpStore.get(redisKey);
            if (mem && mem.expiresAt > Date.now()) {
                stored = mem;
            }
        }
        const isDevOrDemo = process.env.NODE_ENV !== 'production';
        // Fallback in demo mode if demo OTP "123456" is supplied
        if (!stored && isDevOrDemo && cleanOtp === '123456') {
            stored = {
                otp: '123456',
                age: 21,
                aadhaarLast4: '8899',
                linkedMobile: '9876543210',
                expiresAt: Date.now() + 300000
            };
        }
        if (!stored) {
            return res.status(400).json({
                success: false,
                message: 'OTP has expired or is invalid. Please request a new OTP.'
            });
        }
        // Verify OTP match (keep "123456" accepted as a fallback when NODE_ENV !== 'production' for easy testing)
        const isValid = stored.otp === cleanOtp || (isDevOrDemo && cleanOtp === '123456');
        if (!isValid) {
            return res.status(400).json({
                success: false,
                message: 'Incorrect OTP. Please enter the valid 6-digit code.'
            });
        }
        // Persist to PostgreSQL User model inside an RLS-scoped transaction
        const rlsCtx = req.rlsContext || (0, rlsContext_1.buildRlsContextFromUser)(req.user);
        const updatedUser = await (0, rlsContext_1.withRlsTransaction)(database_1.prisma, rlsCtx, async (tx) => {
            const userRow = await tx.user.update({
                where: { id: userId },
                data: {
                    isVerified: true,
                    age: stored.age,
                    aadhaarLast4: stored.aadhaarLast4,
                    kycMethod: 'AADHAAR_OTP',
                    verifiedAt: new Date()
                },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    phone: true,
                    role: true,
                    age: true,
                    isVerified: true,
                    aadhaarLast4: true,
                    kycMethod: true,
                    verifiedAt: true,
                    createdAt: true,
                    updatedAt: true
                }
            });
            await tx.$executeRaw `
        INSERT INTO age_verifications (id, user_id, status, verified_at, provider_ref)
        SELECT gen_random_uuid()::text, ${userId}, 'verified', NOW(), ${'aadhaar_' + stored.aadhaarLast4}
        WHERE EXISTS (SELECT 1 FROM users WHERE id = ${userId})
      `.catch(() => { });
            return userRow;
        });
        // Cleanup OTP
        inMemoryOtpStore.delete(redisKey);
        try {
            await database_1.redis.del(redisKey);
        }
        catch { }
        // Write KYC_VERIFIED entry to AuditLog
        await audit_1.auditLogger.log(userId, 'KYC_VERIFIED', {
            method: 'AADHAAR_OTP',
            aadhaarLast4: stored.aadhaarLast4,
            verifiedAge: stored.age,
            timestamp: new Date().toISOString()
        });
        return res.status(200).json({
            success: true,
            message: 'Aadhaar verified successfully!',
            user: updatedUser
        });
    }
    catch (error) {
        console.error('Verify Aadhaar OTP Error:', error);
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to verify Aadhaar OTP'
        });
    }
};
exports.verifyAadhaarOtp = verifyAadhaarOtp;
exports.aadhaarController = {
    sendOtp: exports.sendAadhaarOtp,
    sendAadhaarOtp: exports.sendAadhaarOtp,
    verifyOtp: exports.verifyAadhaarOtp,
    verifyAadhaarOtp: exports.verifyAadhaarOtp
};
