import crypto from 'crypto'

/**
 * Generates a cryptographically random 6-digit numeric OTP.
 */
export const generateOTP = (): string => {
  const value = crypto.randomInt(0, 999999)
  return value.toString().padStart(6, '0')
}

/**
 * Generates a 64-char hex token suitable for email verification links.
 */
export const generateEmailVerifyToken = (): string =>
  crypto.randomBytes(32).toString('hex')

/**
 * Generates a 64-char hex token suitable for password-reset links.
 */
export const generatePasswordResetToken = (): string =>
  crypto.randomBytes(32).toString('hex')
