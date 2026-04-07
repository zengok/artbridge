import prisma from '../config/database';
import redis from '../config/redis';
import { hashPassword, comparePassword } from '../utils/hash';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt';

export const register = async (data: any) => {
  const { email, username, displayName, password, phone } = data;

  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        { email },
        { username }
      ]
    }
  });

  if (existingUser) {
    throw new Error('E-posta veya kullanıcı adı zaten kullanımda');
  }

  const hashedPassword = await hashPassword(password);

  const newUser = await prisma.user.create({
    data: {
      email,
      username,
      displayName,
      passwordHash: hashedPassword,
      phone,
    }
  });

  const payload = { userId: newUser.id, role: newUser.role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  return {
    user: {
      id: newUser.id,
      email: newUser.email,
      username: newUser.username,
      displayName: newUser.displayName,
    },
    tokens: {
      accessToken,
      refreshToken
    }
  };
};

export const login = async (data: any) => {
  const { emailOrUsername, password } = data;

  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: emailOrUsername },
        { username: emailOrUsername }
      ]
    }
  });

  if (!user || !user.passwordHash) {
    throw new Error('Geçersiz e-posta veya şifre');
  }

  const isPasswordValid = await comparePassword(password, user.passwordHash);

  if (!isPasswordValid) {
    throw new Error('Geçersiz e-posta veya şifre');
  }

  const payload = { userId: user.id, role: user.role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  return {
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
    },
    tokens: {
      accessToken,
      refreshToken
    }
  };
};

export const refreshToken = async (token: string) => {
  // Check if token in blacklist (Redis)
  const isBlacklisted = await redis.get(`bl_${token}`);
  if (isBlacklisted) {
    throw new Error('Geçersiz token');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch (err) {
    throw new Error('Süresi dolmuş veya geçersiz refresh token');
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.userId }
  });

  if (!user) {
    throw new Error('Kullanıcı bulunamadı');
  }

  const payload = { userId: user.id, role: user.role };
  const newAccessToken = generateAccessToken(payload);
  const newRefreshToken = generateRefreshToken(payload);

  // Blacklist old refresh token
  await redis.setex(`bl_${token}`, 7 * 24 * 60 * 60, 'true');

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken
  };
};

export const logout = async (token: string) => {
  await redis.setex(`bl_${token}`, 7 * 24 * 60 * 60, 'true');
  return true;
};
