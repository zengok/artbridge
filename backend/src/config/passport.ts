import passport from 'passport'
import { Strategy as GoogleStrategy } from 'passport-google-oauth20'
import { env } from './env'
import { authService } from '../services/auth.service'
import logger from '../utils/logger'

if (env.googleClientId && env.googleClientSecret) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: env.googleClientId,
        clientSecret: env.googleClientSecret,
        callbackURL: env.googleCallbackUrl,
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value
          if (!email) {
            return done(new Error('Google hesabında e-posta adresi bulunamadı'), undefined)
          }

          const user = await authService.findOrCreateGoogleUser({
            id: profile.id,
            email,
            displayName: profile.displayName,
            photo: profile.photos?.[0]?.value,
          })

          return done(null, user)
        } catch (err) {
          logger.error('Passport Google strategy error', err)
          return done(err as Error, undefined)
        }
      }
    )
  )
} else {
  logger.warn('Google OAuth credentials not configured. /auth/google routes will return 503.')
}

export default passport
