import { prisma } from '../config/database';

export interface AuditLogEntry {
  userId: string;
  action: string;
  details: Record<string, any>;
}

export const auditLogger = {
  /**
   * Records an administrative or sensitive platform event into PostgreSQL.
   */
  async log(userId: string, action: string, details: Record<string, any>) {
    try {
      const entry = await prisma.auditLog.create({
        data: {
          userId,
          action,
          details
        }
      });
      console.log(`📝 [AuditLog] ${action} by User: ${userId}`);
      return entry;
    } catch (error) {
      console.error('[AuditLog] Failed to persist audit log entry:', error);
      return null;
    }
  }
};
