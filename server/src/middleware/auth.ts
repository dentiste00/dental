import type { Request, Response, NextFunction } from 'express';

// Temporary auth layer for local wiring.
// If AUTH_DISABLED=true, all requests pass through.
// Otherwise, reject with 401 (until Clerk is integrated on frontend).
export function authMiddleware() {
  const disabled = String(process.env.AUTH_DISABLED || '').toLowerCase() === 'true';
  return (_req: Request, res: Response, next: NextFunction) => {
    if (disabled) return next();
    return res.status(401).json({ error: 'Unauthenticated (auth not configured)' });
  };
}

export function authOptional() {
  return (_req: Request, _res: Response, next: NextFunction) => next();
}
