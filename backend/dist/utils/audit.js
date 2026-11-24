"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.auditLogger = void 0;
const database_1 = require("../config/database");
exports.auditLogger = {
    /**
     * Records an administrative or sensitive platform event into PostgreSQL.
     */
    async log(userId, action, details) {
        try {
            const entry = await database_1.prisma.auditLog.create({
                data: {
                    userId,
                    action,
                    details
                }
            });
            console.log(`📝 [AuditLog] ${action} by User: ${userId}`);
            return entry;
        }
        catch (error) {
            console.error('[AuditLog] Failed to persist audit log entry:', error);
            return null;
        }
    }
};
