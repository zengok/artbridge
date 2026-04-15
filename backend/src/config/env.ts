import { z } from 'zod'

const envSchema = z.object({
  // Server
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3000),

  // Database
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  // JWT
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),

  // Google OAuth
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_CALLBACK_URL: z.string().optional(),

  // Email (Nodemailer)
  EMAIL_HOST: z.string().optional(),
  EMAIL_PORT: z.coerce.number().default(587),
  EMAIL_USER: z.string().optional(),
  EMAIL_PASS: z.string().optional(),
  EMAIL_FROM: z.string().default('noreply@artbridge.app'),

  // Redis
  REDIS_URL: z.string().optional(),

  // Cloudinary
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),

  // Firebase
  FIREBASE_PROJECT_ID: z.string().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),

  // App
  APP_NAME: z.string().default('ArtBridge'),
  CORS_ORIGIN: z.string().default('*'),
  CLIENT_URL: z.string().default('http://localhost:8081'),

  // AWS S3
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  AWS_REGION: z.string().default('eu-central-1'),
  AWS_BUCKET_NAME: z.string().optional(),
  AWS_BUCKET_URL: z.string().optional(),
  AWS_ENDPOINT: z.string().optional(), // MinIO / localstack for dev

  // Upload limits
  PHOTO_MAX_SIZE_MB: z.coerce.number().default(10),
  VIDEO_MAX_SIZE_MB: z.coerce.number().default(100),
  PRESIGNED_URL_EXPIRY: z.coerce.number().default(300),

  // Sentry
  SENTRY_DSN: z.string().optional(),
})

const _parsed = envSchema.safeParse(process.env)

if (!_parsed.success) {
  const missing = _parsed.error.flatten().fieldErrors
  console.error('❌ Invalid environment variables:')
  Object.entries(missing).forEach(([key, errors]) => {
    console.error(`  ${key}: ${errors?.join(', ')}`)
  })
  if (process.env.NODE_ENV === 'production') {
    process.exit(1)
  }
}

const _data = _parsed.success
  ? _parsed.data
  : envSchema.parse({
      ...process.env,
      DATABASE_URL: process.env.DATABASE_URL ?? 'postgresql://localhost:5432/artbridge',
      JWT_ACCESS_SECRET:
        process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret-change-in-production!!',
      JWT_REFRESH_SECRET:
        process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret-change-in-production!!',
    })

export const env = {
  port: _data.PORT,
  nodeEnv: _data.NODE_ENV,
  databaseUrl: _data.DATABASE_URL,
  jwtAccessSecret: _data.JWT_ACCESS_SECRET,
  jwtRefreshSecret: _data.JWT_REFRESH_SECRET,
  jwtAccessExpiry: _data.JWT_ACCESS_EXPIRY,
  jwtRefreshExpiry: _data.JWT_REFRESH_EXPIRY,
  googleClientId: _data.GOOGLE_CLIENT_ID ?? '',
  googleClientSecret: _data.GOOGLE_CLIENT_SECRET ?? '',
  googleCallbackUrl: _data.GOOGLE_CALLBACK_URL ?? 'http://localhost:3000/api/v1/auth/google/callback',
  emailHost: _data.EMAIL_HOST ?? '',
  emailPort: _data.EMAIL_PORT,
  emailUser: _data.EMAIL_USER ?? '',
  emailPass: _data.EMAIL_PASS ?? '',
  emailFrom: _data.EMAIL_FROM,
  redisUrl: _data.REDIS_URL ?? 'redis://localhost:6379',
  cloudinaryCloudName: _data.CLOUDINARY_CLOUD_NAME,
  cloudinaryApiKey: _data.CLOUDINARY_API_KEY,
  cloudinaryApiSecret: _data.CLOUDINARY_API_SECRET,
  firebaseProjectId: _data.FIREBASE_PROJECT_ID,
  firebaseClientEmail: _data.FIREBASE_CLIENT_EMAIL,
  firebasePrivateKey: _data.FIREBASE_PRIVATE_KEY,
  appName: _data.APP_NAME,
  corsOrigin: _data.CORS_ORIGIN,
  clientUrl: _data.CLIENT_URL,
  sentryDsn: _data.SENTRY_DSN,
  aws: {
    accessKeyId: _data.AWS_ACCESS_KEY_ID ?? '',
    secretAccessKey: _data.AWS_SECRET_ACCESS_KEY ?? '',
    region: _data.AWS_REGION,
    bucketName: _data.AWS_BUCKET_NAME ?? '',
    bucketUrl: _data.AWS_BUCKET_URL ?? '',
    endpoint: _data.AWS_ENDPOINT,
  },
  upload: {
    photoMaxSizeMB: _data.PHOTO_MAX_SIZE_MB,
    videoMaxSizeMB: _data.VIDEO_MAX_SIZE_MB,
    presignedUrlExpiry: _data.PRESIGNED_URL_EXPIRY,
    allowedPhotoTypes: ['image/jpeg', 'image/png', 'image/webp'] as string[],
    allowedVideoTypes: ['video/mp4', 'video/quicktime', 'video/x-m4v'] as string[],
  },
}

export type Env = typeof env
