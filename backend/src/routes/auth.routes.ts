import { Router } from 'express'
import passport from '../config/passport'
import * as authController from '../controllers/auth.controller'
import { validate } from '../middleware/validate.middleware'
import { authenticate } from '../middleware/auth.middleware'
import { authLimiter } from '../middleware/rateLimiter.middleware'
import {
  RegisterSchema,
  LoginSchema,
  RefreshTokenSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
  VerifyEmailSchema,
  ResendVerificationSchema,
} from '../validators/auth.validator'
import { env } from '../config/env'

const router = Router()

// ─── Email / Password ────────────────────────────────────────────────────────

router.post('/register', authLimiter, validate(RegisterSchema), authController.register)
router.post('/login', authLimiter, validate(LoginSchema), authController.login)
router.post('/refresh', validate(RefreshTokenSchema), authController.refresh)
router.post('/logout', authenticate, authController.logout)

router.get('/verify-email', validate(VerifyEmailSchema), authController.verifyEmail)
router.post(
  '/resend-verification',
  authLimiter,
  validate(ResendVerificationSchema),
  authController.resendVerification
)
router.post(
  '/forgot-password',
  authLimiter,
  validate(ForgotPasswordSchema),
  authController.forgotPassword
)
router.post('/reset-password', validate(ResetPasswordSchema), authController.resetPassword)

// ─── Google OAuth ─────────────────────────────────────────────────────────────

const googleConfigured = Boolean(env.googleClientId && env.googleClientSecret)

if (googleConfigured) {
  router.get(
    '/google',
    passport.authenticate('google', { scope: ['profile', 'email'], session: false })
  )
  router.get(
    '/google/callback',
    passport.authenticate('google', {
      session: false,
      failureRedirect: '/api/v1/auth/google/error',
    }),
    authController.googleCallback
  )
} else {
  router.get('/google', authController.googleCallbackError)
  router.get('/google/callback', authController.googleCallbackError)
}

router.get('/google/error', authController.googleCallbackError)

// POST /api/v1/auth/google/token  (Mobile — ID token doğrula, JWT dön)
router.post('/google/token', authLimiter, authController.googleTokenSignIn)

export default router
