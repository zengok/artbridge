import { Request, Response, NextFunction } from 'express';
import * as authService from '../services/auth.service';
import { sendResponse } from '../utils/response';

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await authService.register(req.body);
    return sendResponse(res, 201, true, result, 'Kayıt başarılı');
  } catch (error: any) {
    if (error.message.includes('kullanımda')) {
      return sendResponse(res, 400, false, undefined, error.message);
    }
    next(error);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await authService.login(req.body);
    return sendResponse(res, 200, true, result, 'Giriş başarılı');
  } catch (error: any) {
    if (error.message.includes('Geçersiz')) {
      return sendResponse(res, 401, false, undefined, error.message);
    }
    next(error);
  }
};

export const refresh = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.body;
    const tokens = await authService.refreshToken(refreshToken);
    return sendResponse(res, 200, true, tokens, 'Token yenilendi');
  } catch (error: any) {
    return sendResponse(res, 403, false, undefined, error.message);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await authService.logout(refreshToken);
    }
    return sendResponse(res, 200, true, null, 'Çıkış başarılı');
  } catch (error) {
    next(error);
  }
};
