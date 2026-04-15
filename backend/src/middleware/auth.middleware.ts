import { Request, Response, NextFunction, RequestHandler } from 'express'
import { verifyAccessToken } from '../utils/token'
import { sendResponse } from '../utils/response'
import logger from '../utils/logger'

export const authenticate: RequestHandler = (req, res, next) => {
  const authHeader = req.headers.authorization

  if (!authHeader?.startsWith('Bearer ')) {
    return sendResponse(res, 401, false, undefined, 'Yetkisiz erişim', 'Missing or invalid token')
  }

  const token = authHeader.split(' ')[1]
  const payload = verifyAccessToken(token)

  if (!payload) {
    logger.warn('Invalid or expired access token')
    return sendResponse(
      res,
      401,
      false,
      undefined,
      'Geçersiz veya süresi dolmuş token',
      'Invalid or expired token'
    )
  }

  req.user = { id: payload.sub, sub: payload.sub, userId: payload.sub, role: payload.role }
  next()
}

export const optionalAuth: RequestHandler = (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader?.startsWith('Bearer ')) return next()

    const token = authHeader.split(' ')[1]
    const payload = verifyAccessToken(token)

    if (payload) {
      req.user = { id: payload.sub, sub: payload.sub, userId: payload.sub, role: payload.role }
    }
  } catch {
    // Silently ignore — optional auth never blocks the request
  }
  next()
}

export const requireRole =
  (...roles: string[]): RequestHandler =>
  (req, res, next) => {
    if (!req.user) {
      return sendResponse(res, 401, false, undefined, 'Yetkisiz erişim')
    }

    if (!roles.includes(req.user.role)) {
      return sendResponse(
        res,
        403,
        false,
        undefined,
        'Bu işlem için yetkiniz bulunmamaktadır'
      )
    }

    next()
  }
