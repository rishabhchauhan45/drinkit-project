import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { buildRlsContextFromUser, RlsContext } from '../db/rlsContext';

declare global {
  namespace Express {
    interface Request {
      user?: any;
      rlsContext?: RlsContext;
    }
  }
}

export const verifyToken = (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, error: 'No token provided' });

    const decoded: any = jwt.verify(token, process.env.JWT_SECRET!);
    req.user = decoded;

    const rlsContext = buildRlsContextFromUser(decoded);
    if (rlsContext) {
      req.rlsContext = rlsContext;
    }

    next();
  } catch (error) {
    res.status(401).json({ success: false, error: 'Invalid token' });
  }
};

/**
 * Optional auth middleware for public routes (catalog, preview, tracking):
 * attaches `req.user` & `req.rlsContext` if a valid Bearer token is present,
 * and allows unauthenticated requests to proceed without failing.
 */
export const optionalVerifyToken = (req: Request, _res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (token && process.env.JWT_SECRET) {
      const decoded: any = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded;
      const rlsContext = buildRlsContextFromUser(decoded);
      if (rlsContext) {
        req.rlsContext = rlsContext;
      }
    }
  } catch {
    // Public fallback when no valid session token is provided
  }
  next();
};

export const checkRole = (roles: string[]) => (req: Request, res: Response, next: NextFunction) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, error: 'Insufficient permissions' });
  }
  next();
};
