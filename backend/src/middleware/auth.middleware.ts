import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { sendResponse } from '../utils/response';
import logger from '../utils/logger';

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return sendResponse(res, 401, false, undefined, 'Yetkisiz erişim', 'Missing or invalid token');
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = verifyAccessToken(token);
    req.user = decoded;
    next();
  } catch (err: any) {
    logger.error('Token verification error', err);
    return sendResponse(res, 403, false, undefined, 'Geçersiz veya süresi dolmuş token', 'Invalid or expired token');
  }
};
// Opsiyonel auth - token varsa user'ı ekle, yoksa geç
export const optionalAuth = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }
    
    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);
    
    (req as any).user = decoded;
    next();
  } catch (error) {
    next();
  }
};
