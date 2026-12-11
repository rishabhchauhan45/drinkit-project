"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkRole = exports.optionalVerifyToken = exports.verifyToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const rlsContext_1 = require("../db/rlsContext");
const verifyToken = (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token)
            return res.status(401).json({ success: false, error: 'No token provided' });
        const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        const rlsContext = (0, rlsContext_1.buildRlsContextFromUser)(decoded);
        if (rlsContext) {
            req.rlsContext = rlsContext;
        }
        next();
    }
    catch (error) {
        res.status(401).json({ success: false, error: 'Invalid token' });
    }
};
exports.verifyToken = verifyToken;
/**
 * Optional auth middleware for public routes (catalog, preview, tracking):
 * attaches `req.user` & `req.rlsContext` if a valid Bearer token is present,
 * and allows unauthenticated requests to proceed without failing.
 */
const optionalVerifyToken = (req, _res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (token && process.env.JWT_SECRET) {
            const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
            req.user = decoded;
            const rlsContext = (0, rlsContext_1.buildRlsContextFromUser)(decoded);
            if (rlsContext) {
                req.rlsContext = rlsContext;
            }
        }
    }
    catch {
        // Public fallback when no valid session token is provided
    }
    next();
};
exports.optionalVerifyToken = optionalVerifyToken;
const checkRole = (roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({ success: false, error: 'Insufficient permissions' });
    }
    next();
};
exports.checkRole = checkRole;
