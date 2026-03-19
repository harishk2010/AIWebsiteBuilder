import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { JwtPayload } from '../types';

export interface AuthRequest extends Request {
  user?: { id: string; email: string };
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ detail: 'Missing Authorization header' });
  }
  try {
    const payload = jwt.verify(header.split(' ')[1], config.jwtSecret) as JwtPayload;
    req.user = { id: payload.userId, email: payload.email };
    next();
  } catch {
    return res.status(401).json({ detail: 'Token expired or invalid. Please log in again.' });
  }
}
