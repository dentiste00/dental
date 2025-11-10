import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

type JwtPayload = { id: string; username: string; role: string };

export function authMiddleware() {
  const secret = process.env.JWT_SECRET || 'dev-secret';
  return (req: Request, res: Response, next: NextFunction) => {
    const token = req.cookies?.token || (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : undefined);
    if (!token) {
      return res.status(401).json({ error: 'Unauthorized', message: 'No token provided' });
    }
    try {
      const decoded = jwt.verify(token, secret) as JwtPayload;
      (req as any).user = decoded;
      next();
    } catch (err: any) {
      const isProd = process.env.NODE_ENV === 'production';
      res.clearCookie('token', { httpOnly: true, sameSite: isProd ? 'none' : 'lax', secure: isProd, path: '/' });
      return res.status(401).json({ error: 'Invalid token', message: err?.message || 'invalid' });
    }
  };
}

export function authOptional() {
  const secret = process.env.JWT_SECRET || 'dev-secret';
  return (req: Request, _res: Response, next: NextFunction) => {
    const token = req.cookies?.token || (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : undefined);
    if (token) {
      try {
        const decoded = jwt.verify(token, secret) as JwtPayload;
        (req as any).user = decoded;
      } catch {}
    }
    next();
  };
}
