import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';
import { sendResponse } from '../utils/response';

const isDev = process.env.NODE_ENV === 'development';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  logger.error(err.message || 'Internal Server Error', { stack: err.stack });

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Sunucu hatası oluştu';

  // Stack trace sadece development ortamında response'a eklenir
  const debugInfo = isDev ? err.stack : undefined;

  return sendResponse(res, statusCode, false, undefined, message, debugInfo);
};
