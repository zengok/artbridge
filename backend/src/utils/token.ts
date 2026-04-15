import jwt from 'jsonwebtoken'
import { env } from '../config/env'

export interface JwtPayload {
  sub: string   // userId
  role: string
  iat: number
  exp: number
}

export const generateAccessToken = (userId: string, role: string): string => {
  return jwt.sign({ sub: userId, role }, env.jwtAccessSecret as jwt.Secret, {
    expiresIn: env.jwtAccessExpiry,
  } as jwt.SignOptions)
}

export const generateRefreshToken = (userId: string): string => {
  return jwt.sign({ sub: userId, role: '' }, env.jwtRefreshSecret as jwt.Secret, {
    expiresIn: env.jwtRefreshExpiry,
  } as jwt.SignOptions)
}

export const verifyAccessToken = (token: string): JwtPayload | null => {
  try {
    return jwt.verify(token, env.jwtAccessSecret) as JwtPayload
  } catch {
    return null
  }
}

export const verifyRefreshToken = (token: string): JwtPayload | null => {
  try {
    return jwt.verify(token, env.jwtRefreshSecret) as JwtPayload
  } catch {
    return null
  }
}
