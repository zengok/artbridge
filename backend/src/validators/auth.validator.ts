import { z } from 'zod';

export const registerSchema = z.object({
  body: z.object({
    email: z.string().email('Geçerli bir e-posta adresi giriniz'),
    password: z.string().min(6, 'Şifre en az 6 karakter olmalıdır'),
    displayName: z.string().min(2, 'İsim en az 2 karakter olmalıdır').max(100, 'İsim en fazla 100 karakter olabilir'),
    username: z.string().min(3, 'Kullanıcı adı en az 3 karakter olmalıdır').max(50, 'Kullanıcı adı en fazla 50 karakter olabilir'),
    phone: z.string().optional()
  }),
});

export const loginSchema = z.object({
  body: z.object({
    emailOrUsername: z.string().min(3, 'Geçerli bir e-posta adresi veya kullanıcı adı giriniz'),
    password: z.string().min(6, 'Şifre en az 6 karakter olmalıdır'),
  }),
});

export const refreshSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, 'Refresh token gereklidir'),
  }),
});
