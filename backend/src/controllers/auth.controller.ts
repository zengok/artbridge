import { Request, Response, NextFunction } from 'express'
import { authService, AppError } from '../services/auth.service'
import { generateAccessToken, generateRefreshToken } from '../utils/token'
import { sendResponse } from '../utils/response'
import { env } from '../config/env'

// ─── Helper ──────────────────────────────────────────────────────────────────

const handleAppError = (err: unknown, res: Response, next: NextFunction) => {
  if (err instanceof AppError) {
    return sendResponse(res, err.statusCode, false, undefined, err.message)
  }
  next(err)
}

// ─── Controllers ─────────────────────────────────────────────────────────────

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await authService.register(req.body)
    return sendResponse(res, 201, true, result, 'Kayıt başarılı. E-postanızı doğrulayın.')
  } catch (err) {
    handleAppError(err, res, next)
  }
}

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await authService.login(req.body)
    return sendResponse(res, 200, true, result, 'Giriş başarılı')
  } catch (err) {
    handleAppError(err, res, next)
  }
}

export const refresh = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.body
    const tokens = await authService.refreshToken(refreshToken)
    return sendResponse(res, 200, true, tokens, 'Token yenilendi')
  } catch (err) {
    handleAppError(err, res, next)
  }
}

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await authService.logout(req.user!.id)
    return res.status(204).send()
  } catch (err) {
    next(err)
  }
}

export const verifyEmail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token } = req.query as { token: string }
    await authService.verifyEmail(token)
    return sendResponse(res, 200, true, undefined, 'E-posta adresiniz başarıyla doğrulandı')
  } catch (err) {
    handleAppError(err, res, next)
  }
}

export const forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await authService.forgotPassword(req.body.email)
    // Always respond 200 to prevent email enumeration
    return sendResponse(
      res,
      200,
      true,
      undefined,
      'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi'
    )
  } catch (err) {
    next(err)
  }
}

export const resetPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token, newPassword } = req.body
    await authService.resetPassword(token, newPassword)
    return sendResponse(res, 200, true, undefined, 'Şifreniz başarıyla sıfırlandı')
  } catch (err) {
    handleAppError(err, res, next)
  }
}

export const resendVerification = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await authService.resendVerificationEmail(req.body.email)
    return sendResponse(
      res,
      200,
      true,
      undefined,
      'Doğrulama e-postası gönderildi'
    )
  } catch (err) {
    next(err)
  }
}

// ─── Google OAuth ─────────────────────────────────────────────────────────────

export const googleCallback = async (req: Request, res: Response) => {
  // Passport has already authenticated and attached req.user via the strategy
  const googleUser = req.user as { id: string; role: string } | undefined

  if (!googleUser?.id) {
    return res.redirect(`${env.clientUrl}/auth/error?reason=google_failed`)
  }

  const accessToken = generateAccessToken(googleUser.id, googleUser.role)
  const newRefreshToken = generateRefreshToken(googleUser.id)

  res.redirect(
    `${env.clientUrl}/auth/callback?accessToken=${accessToken}&refreshToken=${newRefreshToken}`
  )
}

export const googleCallbackError = (_req: Request, res: Response) => {
  if (!env.googleClientId) {
    return sendResponse(res, 503, false, undefined, 'Google OAuth henüz yapılandırılmamış')
  }
  return sendResponse(res, 500, false, undefined, 'Google ile giriş başarısız')
}

// ─── POST /auth/google/token (Mobile) ────────────────────────────────────────

export const googleTokenSignIn = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { idToken } = req.body
    if (!idToken || typeof idToken !== 'string') {
      return sendResponse(res, 400, false, undefined, 'idToken gereklidir')
    }
    const result = await authService.signInWithGoogleToken(idToken)
    return sendResponse(res, 200, true, result, 'Google girişi başarılı')
  } catch (err) {
    handleAppError(err, res, next)
  }
}
