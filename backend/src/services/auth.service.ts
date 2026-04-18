import prisma from '../config/database'
import { hashPassword, comparePassword } from '../utils/hash'
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/token'
import { generateEmailVerifyToken, generatePasswordResetToken } from '../utils/crypto'
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendWelcomeEmail,
} from './email.service'
import logger from '../utils/logger'
// E-posta doğrulaması deaktif — tüm kayıtlar otomatik doğrulanır
const IS_DEV_WITHOUT_EMAIL = true

// ─── Error class ─────────────────────────────────────────────────────────────

export class AppError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message)
    this.name = 'AppError'
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const SAFE_USER_FIELDS = {
  id: true,
  email: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  bio: true,
  role: true,
  isVerified: true,
  authProvider: true,
  artCategories: true,
  createdAt: true,
} as const

// ─── DTOs ────────────────────────────────────────────────────────────────────

export interface RegisterDto {
  email: string
  password: string
  username: string
  displayName: string
  phone?: string
}

export interface LoginDto {
  email: string
  password: string
}

// ─── AuthService ──────────────────────────────────────────────────────────────

export class AuthService {
  async register(data: RegisterDto) {
    const { email, password, username, displayName, phone } = data

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
      select: { email: true, username: true },
    })

    if (existing) {
      const field = existing.email === email ? 'E-posta' : 'Kullanıcı adı'
      throw new AppError(`${field} zaten kullanımda`, 409)
    }

    const passwordHash = await hashPassword(password)
    const emailVerifyToken = generateEmailVerifyToken()
    const emailVerifyExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000)

    const user = await prisma.user.create({
      data: {
        email,
        username,
        displayName,
        passwordHash,
        phone: phone ?? null,
        // Dev ortamında SMTP yoksa hesabı otomatik doğrulanmış aç
        isVerified: IS_DEV_WITHOUT_EMAIL,
        emailVerifyToken: IS_DEV_WITHOUT_EMAIL ? null : emailVerifyToken,
        emailVerifyExpiry: IS_DEV_WITHOUT_EMAIL ? null : emailVerifyExpiry,
      },
      select: SAFE_USER_FIELDS,
    })

    if (IS_DEV_WITHOUT_EMAIL) {
      logger.warn(`[DEV] SMTP yapılandırılmamış — ${email} otomatik doğrulandı`)
    }

    const accessToken = generateAccessToken(user.id, user.role)
    const refreshToken = generateRefreshToken(user.id)

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken },
    })

    // E-posta doğrulaması sadece SMTP yapılandırıldığında gönderilir
    if (!IS_DEV_WITHOUT_EMAIL) {
      sendVerificationEmail(email, emailVerifyToken).catch((err) =>
        logger.error('sendVerificationEmail failed', err)
      )
    }

    return { user, accessToken, refreshToken }
  }

  async login(data: LoginDto) {
    const { email, password } = data

    const user = await prisma.user.findUnique({ where: { email } })

    if (!user || !user.passwordHash) {
      throw new AppError('Geçersiz e-posta veya şifre', 401)
    }

    if (user.isBanned) {
      throw new AppError('Hesabınız askıya alınmıştır. Destek ile iletişime geçin.', 403)
    }

    const valid = await comparePassword(password, user.passwordHash)
    if (!valid) {
      throw new AppError('Geçersiz e-posta veya şifre', 401)
    }

    if (!user.isVerified && !IS_DEV_WITHOUT_EMAIL) {
      throw new AppError('E-posta adresinizi doğrulayın. Gelen kutunuzu kontrol edin.', 403)
    }

    const accessToken = generateAccessToken(user.id, user.role)
    const refreshToken = generateRefreshToken(user.id)

    await prisma.user.update({ where: { id: user.id }, data: { refreshToken } })

    const safeUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: SAFE_USER_FIELDS,
    })

    return { user: safeUser!, accessToken, refreshToken }
  }

  async refreshToken(token: string) {
    const payload = verifyRefreshToken(token)
    if (!payload) throw new AppError('Geçersiz veya süresi dolmuş refresh token', 401)

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, role: true, refreshToken: true, isBanned: true },
    })

    if (!user || user.refreshToken !== token) {
      throw new AppError('Geçersiz refresh token', 401)
    }

    if (user.isBanned) throw new AppError('Hesabınız askıya alınmıştır.', 403)

    const newAccessToken = generateAccessToken(user.id, user.role)
    const newRefreshToken = generateRefreshToken(user.id)

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: newRefreshToken },
    })

    return { accessToken: newAccessToken, refreshToken: newRefreshToken }
  }

  async logout(userId: string) {
    await prisma.user.update({ where: { id: userId }, data: { refreshToken: null } })
  }

  async verifyEmail(token: string) {
    const user = await prisma.user.findUnique({
      where: { emailVerifyToken: token },
      select: {
        id: true,
        email: true,
        displayName: true,
        emailVerifyExpiry: true,
        isVerified: true,
      },
    })

    if (!user) throw new AppError('Geçersiz doğrulama bağlantısı', 400)
    if (user.isVerified) return

    if (user.emailVerifyExpiry && user.emailVerifyExpiry < new Date()) {
      throw new AppError(
        'Doğrulama bağlantısının süresi dolmuş. Lütfen yeni bir tane isteyin.',
        400
      )
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { isVerified: true, emailVerifyToken: null, emailVerifyExpiry: null },
    })

    sendWelcomeEmail(user.email!, user.displayName).catch((err) =>
      logger.error('sendWelcomeEmail failed', err)
    )
  }

  async forgotPassword(email: string) {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, isBanned: true },
    })

    // Silently succeed — prevents email enumeration
    if (!user || user.isBanned) return

    const resetToken = generatePasswordResetToken()
    const resetExpiry = new Date(Date.now() + 15 * 60 * 1000)

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordResetToken: resetToken, passwordResetExpiry: resetExpiry },
    })

    sendPasswordResetEmail(email, resetToken).catch((err) =>
      logger.error('sendPasswordResetEmail failed', err)
    )
  }

  async resetPassword(token: string, newPassword: string) {
    const user = await prisma.user.findUnique({
      where: { passwordResetToken: token },
      select: { id: true, passwordResetExpiry: true },
    })

    if (!user) throw new AppError('Geçersiz şifre sıfırlama bağlantısı', 400)

    if (!user.passwordResetExpiry || user.passwordResetExpiry < new Date()) {
      throw new AppError(
        'Şifre sıfırlama bağlantısının süresi dolmuş. Lütfen yeni bir tane isteyin.',
        400
      )
    }

    const passwordHash = await hashPassword(newPassword)

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        passwordResetToken: null,
        passwordResetExpiry: null,
        refreshToken: null,
      },
    })
  }

  async resendVerificationEmail(email: string) {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, isVerified: true, isBanned: true },
    })

    if (!user || user.isVerified || user.isBanned) return

    const emailVerifyToken = generateEmailVerifyToken()
    const emailVerifyExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000)

    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerifyToken, emailVerifyExpiry },
    })

    sendVerificationEmail(email, emailVerifyToken).catch((err) =>
      logger.error('resendVerificationEmail failed', err)
    )
  }

  /** Called by Passport after successful Google OAuth. */
  async findOrCreateGoogleUser(profile: {
    id: string
    email: string
    displayName: string
    photo?: string
  }) {
    // 1. Önce googleId ile ara
    const byGoogleId = await prisma.user.findUnique({
      where: { googleId: profile.id },
      select: SAFE_USER_FIELDS,
    })
    if (byGoogleId) return byGoogleId

    // 2. Aynı e-posta ile kayıtlı hesap var mı?
    const byEmail = await prisma.user.findUnique({
      where: { email: profile.email },
    })

    if (byEmail) {
      // E-posta eşleşti — googleId'yi bağla ve avatarı güncelle
      return prisma.user.update({
        where: { id: byEmail.id },
        data: {
          googleId: profile.id,
          authProvider: 'GOOGLE',
          avatarUrl: byEmail.avatarUrl ?? profile.photo ?? null,
          isVerified: true,
        },
        select: SAFE_USER_FIELDS,
      })
    }

    // 3. Yeni kullanıcı oluştur
    // Benzersiz kullanıcı adı üret
    const baseUsername = profile.email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 20)
    let username = baseUsername
    let attempt = 0
    while (await prisma.user.findUnique({ where: { username } })) {
      attempt++
      username = `${baseUsername}${attempt}`.slice(0, 20)
    }

    const user = await prisma.user.create({
      data: {
        email: profile.email,
        displayName: profile.displayName || profile.email.split('@')[0],
        username,
        googleId: profile.id,
        avatarUrl: profile.photo ?? null,
        authProvider: 'GOOGLE',
        isVerified: true,
      },
      select: SAFE_USER_FIELDS,
    })

    sendWelcomeEmail(profile.email, profile.displayName).catch((err) =>
      logger.error('sendWelcomeEmail (Google) failed', err)
    )

    return user
  }

  /** Called by mobile app: verifies Google ID token, returns JWT tokens */
  async signInWithGoogleToken(idToken: string) {
    // Google tokeninfo endpoint ile doğrula (ek paket gerekmez)
    const tokenInfoUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
    const tokenInfoRes = await fetch(tokenInfoUrl)

    if (!tokenInfoRes.ok) {
      throw new AppError('Geçersiz Google token', 401)
    }

    const tokenInfo = await tokenInfoRes.json() as {
      sub?: string
      email?: string
      name?: string
      picture?: string
      aud?: string
      error_description?: string
    }

    if (!tokenInfo.sub || !tokenInfo.email) {
      throw new AppError('Google token doğrulanamadı', 401)
    }

    const user = await this.findOrCreateGoogleUser({
      id: tokenInfo.sub,
      email: tokenInfo.email,
      displayName: tokenInfo.name ?? tokenInfo.email.split('@')[0],
      photo: tokenInfo.picture,
    })

    const accessToken = generateAccessToken(user.id, user.role)
    const refreshToken = generateRefreshToken(user.id)

    await prisma.user.update({ where: { id: user.id }, data: { refreshToken } })

    return { user, accessToken, refreshToken }
  }
}

export const authService = new AuthService()
