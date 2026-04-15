/**
 * @deprecated Use src/utils/token.ts instead.
 * This shim keeps backward compatibility for existing callers.
 */
import {
  generateAccessToken as _generateAccessToken,
  generateRefreshToken as _generateRefreshToken,
  verifyAccessToken as _verifyAccessToken,
  verifyRefreshToken as _verifyRefreshToken,
  type JwtPayload,
} from './token'

export { JwtPayload }

/** @deprecated Legacy shape — old callers passed { userId, role } */
export interface TokenPayload {
  userId: string
  role: string
}

export const generateAccessToken = (payload: TokenPayload): string =>
  _generateAccessToken(payload.userId, payload.role)

export const generateRefreshToken = (payload: TokenPayload): string =>
  _generateRefreshToken(payload.userId)

export const verifyAccessToken = (token: string): TokenPayload => {
  const p = _verifyAccessToken(token)
  if (!p) throw new Error('Invalid token')
  return { userId: p.sub, role: p.role }
}

export const verifyRefreshToken = (token: string): TokenPayload => {
  const p = _verifyRefreshToken(token)
  if (!p) throw new Error('Invalid token')
  return { userId: p.sub, role: p.role }
}
