import { z } from 'zod'

const passwordSchema = z
  .string()
  .min(8, 'Şifre en az 8 karakter olmalıdır')
  .regex(/[A-Z]/, 'Şifre en az 1 büyük harf içermelidir')
  .regex(/[a-z]/, 'Şifre en az 1 küçük harf içermelidir')
  .regex(/[0-9]/, 'Şifre en az 1 rakam içermelidir')

export const RegisterSchema = z.object({
  body: z.object({
    email: z.string().email('Geçerli bir e-posta adresi giriniz'),
    password: passwordSchema,
    username: z
      .string()
      .min(3, 'Kullanıcı adı en az 3 karakter olmalıdır')
      .max(20, 'Kullanıcı adı en fazla 20 karakter olabilir')
      .regex(/^[a-z0-9_]+$/, 'Kullanıcı adı sadece küçük harf, rakam ve _ içerebilir'),
    displayName: z
      .string()
      .min(2, 'İsim en az 2 karakter olmalıdır')
      .max(50, 'İsim en fazla 50 karakter olabilir'),
    phone: z.string().optional(),
  }),
})

export const LoginSchema = z.object({
  body: z.object({
    email: z.string().email('Geçerli bir e-posta adresi giriniz'),
    password: z.string().min(1, 'Şifre gereklidir'),
  }),
})

export const ForgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email('Geçerli bir e-posta adresi giriniz'),
  }),
})

export const ResetPasswordSchema = z.object({
  body: z.object({
    token: z.string().min(1, 'Token gereklidir'),
    newPassword: passwordSchema,
  }),
})

export const RefreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, 'Refresh token gereklidir'),
  }),
})

export const VerifyEmailSchema = z.object({
  query: z.object({
    token: z.string().min(1, 'Doğrulama token gereklidir'),
  }),
})

export const ResendVerificationSchema = z.object({
  body: z.object({
    email: z.string().email('Geçerli bir e-posta adresi giriniz'),
  }),
})

// Legacy aliases — keep existing route imports working
export const registerSchema = RegisterSchema
export const loginSchema = LoginSchema
export const refreshSchema = RefreshTokenSchema

// TypeScript inferred types
export type RegisterDto = z.infer<typeof RegisterSchema>['body']
export type LoginDto = z.infer<typeof LoginSchema>['body']
export type ForgotPasswordDto = z.infer<typeof ForgotPasswordSchema>['body']
export type ResetPasswordDto = z.infer<typeof ResetPasswordSchema>['body']
export type RefreshTokenDto = z.infer<typeof RefreshTokenSchema>['body']
