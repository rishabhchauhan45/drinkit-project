"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMailerConfig = getMailerConfig;
exports.createMailerTransporter = createMailerTransporter;
const nodemailer_1 = __importDefault(require("nodemailer"));
function getMailerConfig() {
    const enabled = String(process.env.EMAIL_ENABLED || 'false').trim().toLowerCase() === 'true';
    const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
    const port = Number(process.env.SMTP_PORT) || 587;
    const secure = process.env.SMTP_SECURE !== undefined
        ? String(process.env.SMTP_SECURE).trim().toLowerCase() === 'true'
        : port === 465;
    const user = (process.env.SMTP_USER || '').trim();
    // Strip accidental spaces copied from Gmail 16-character App Password UI
    const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
    const from = (process.env.EMAIL_FROM ||
        (user ? `"DrinkIt" <${user}>` : '"DrinkIt" <no-reply@drinkit.app>')).trim();
    return {
        enabled,
        host,
        port,
        secure,
        user,
        pass,
        from,
        isReady: enabled && user.length > 0 && pass.length > 0,
    };
}
function createMailerTransporter(cfg = getMailerConfig()) {
    return nodemailer_1.default.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        auth: {
            user: cfg.user,
            pass: cfg.pass,
        },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
    });
}
