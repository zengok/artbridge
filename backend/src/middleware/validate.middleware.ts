import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { sendResponse } from '../utils/response';

export const validate = (schema: any) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      return next();
    } catch (error: any) {
      if (error instanceof ZodError) {
        return sendResponse(res, 400, false, (error as any).errors, 'Geçersiz veri formatı', 'Validation error');
      }
      return next(error);
    }
  };
};
