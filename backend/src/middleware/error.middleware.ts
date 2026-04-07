import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';
import { sendResponse } from '../utils/response';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  logger.error(err.message || 'Internal Server Error', { stack: err.stack });

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Sunucu hatası oluştu';

  return sendResponse(res, statusCode, false, undefined, message, err.stack);
};
