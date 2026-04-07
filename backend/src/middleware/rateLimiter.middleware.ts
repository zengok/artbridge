import rateLimit from 'express-rate-limit';

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 requests per window
  message: {
    success: false,
    message: 'Çok fazla giriş denemesi, lütfen 15 dakika sonra tekrar deneyin.'
  },
  standardHeaders: true, 
  legacyHeaders: false,
});

export const generalLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // Limit to 100 requests per minute
  message: {
    success: false,
    message: 'Çok fazla istek gönderdiniz, lütfen bekleyin.'
  },
  standardHeaders: true, 
  legacyHeaders: false,
});

export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  message: {
    success: false,
    message: 'Saatlik yükleme limitinize ulaştınız.'
  },
  standardHeaders: true, 
  legacyHeaders: false,
});

export const commentLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 30,
  message: {
    success: false,
    message: 'Çok fazla yorum yaptınız, lütfen biraz bekleyin.'
  },
  standardHeaders: true, 
  legacyHeaders: false,
});

export const followLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  message: {
    success: false,
    message: 'Çok hızlı takip ediyorsunuz, lütfen biraz bekleyin.'
  },
  standardHeaders: true, 
  legacyHeaders: false,
});
