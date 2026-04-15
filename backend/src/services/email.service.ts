import nodemailer from 'nodemailer'
import { env } from '../config/env'
import logger from '../utils/logger'

const transporter = nodemailer.createTransport({
  host: env.emailHost || 'smtp.ethereal.email',
  port: env.emailPort,
  secure: env.emailPort === 465,
  auth:
    env.emailUser && env.emailPass
      ? { user: env.emailUser, pass: env.emailPass }
      : undefined,
})

const sendMail = async (to: string, subject: string, html: string): Promise<void> => {
  try {
    await transporter.sendMail({ from: env.emailFrom, to, subject, html })
    logger.info(`Email sent to ${to}: ${subject}`)
  } catch (err) {
    logger.error(`Failed to send email to ${to}`, err)
    // Don't throw — email failure must not break the auth flow in development
    if (env.nodeEnv === 'production') throw err
  }
}

export const sendVerificationEmail = async (to: string, token: string): Promise<void> => {
  const link = `${env.clientUrl}/verify-email?token=${token}`
  await sendMail(
    to,
    `${env.appName} — E-posta adresinizi doğrulayın`,
    `
    <div style="font-family:sans-serif;max-width:480px;margin:auto">
      <h2 style="color:#1A5276">ArtBridge'e Hoşgeldiniz!</h2>
      <p>Hesabınızı etkinleştirmek için aşağıdaki butona tıklayın.</p>
      <a href="${link}"
         style="display:inline-block;padding:12px 24px;background:#E67E22;color:#fff;
                border-radius:6px;text-decoration:none;font-weight:bold;margin:16px 0">
        E-Postamı Doğrula
      </a>
      <p style="color:#666;font-size:13px">
        Bu bağlantı 24 saat geçerlidir.<br>
        Eğer bu işlemi siz başlatmadıysanız bu e-postayı görmezden gelin.
      </p>
    </div>
    `
  )
}

export const sendPasswordResetEmail = async (to: string, token: string): Promise<void> => {
  const link = `${env.clientUrl}/reset-password?token=${token}`
  await sendMail(
    to,
    `${env.appName} — Şifre Sıfırlama`,
    `
    <div style="font-family:sans-serif;max-width:480px;margin:auto">
      <h2 style="color:#1A5276">Şifre Sıfırlama</h2>
      <p>Şifrenizi sıfırlamak için aşağıdaki butona tıklayın.</p>
      <a href="${link}"
         style="display:inline-block;padding:12px 24px;background:#E67E22;color:#fff;
                border-radius:6px;text-decoration:none;font-weight:bold;margin:16px 0">
        Şifremi Sıfırla
      </a>
      <p style="color:#666;font-size:13px">
        Bu bağlantı 15 dakika geçerlidir.<br>
        Eğer şifre sıfırlama talebinde bulunmadıysanız bu e-postayı görmezden gelin.
      </p>
    </div>
    `
  )
}

export const sendWelcomeEmail = async (to: string, fullName: string): Promise<void> => {
  await sendMail(
    to,
    `${env.appName}'e Hoşgeldiniz, ${fullName}!`,
    `
    <div style="font-family:sans-serif;max-width:480px;margin:auto">
      <h2 style="color:#1A5276">Aramıza Hoşgeldiniz, ${fullName}!</h2>
      <p>
        Hesabınız başarıyla doğrulandı. Artık müzik, tiyatro, resim, dans ve edebiyat
        gibi alanlarda içeriklerinizi paylaşabilirsiniz.
      </p>
      <a href="${env.clientUrl}"
         style="display:inline-block;padding:12px 24px;background:#1A5276;color:#fff;
                border-radius:6px;text-decoration:none;font-weight:bold;margin:16px 0">
        Uygulamayı Aç
      </a>
    </div>
    `
  )
}
