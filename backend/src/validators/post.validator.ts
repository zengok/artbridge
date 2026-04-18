import { z } from 'zod';

const ART_CATEGORIES = [
  'MUZIK', 'TIYATRO', 'RESIM', 'DANS', 'EDEBIYAT', 'FOTOGRAF', 'DIGER',
] as const;

// Fotoğraf gönderisi için schema
export const createPostSchema = z.object({
  title: z
    .string()
    .min(3, 'Başlık en az 3 karakter olmalı')
    .max(200, 'Başlık en fazla 200 karakter olabilir')
    .trim(),
  description: z
    .string()
    .max(2000, 'Açıklama en fazla 2000 karakter olabilir')
    .optional()
    .nullable(),
  category: z.enum(ART_CATEGORIES),
  mediaUrls: z
    .array(z.string().url('Geçersiz URL'))
    .min(1, 'En az bir medya gerekli')
    .max(5, 'En fazla 5 medya yükleyebilirsiniz'),
  thumbnailUrl: z.string().url().optional().nullable(),
  mediaType: z.enum(['image', 'video']).optional(),
});

// Video gönderisi için schema (uploadJobId ile)
export const createVideoPostSchema = z.object({
  title: z
    .string()
    .min(3, 'Başlık en az 3 karakter olmalı')
    .max(200, 'Başlık en fazla 200 karakter olabilir')
    .trim(),
  description: z
    .string()
    .max(2000, 'Açıklama en fazla 2000 karakter olabilir')
    .optional()
    .nullable(),
  category: z.enum(ART_CATEGORIES),
  // Onaylanmış video yükleme job ID'si
  uploadJobId: z.string().min(1, 'uploadJobId gereklidir'),
  // Opsiyonel: mobil thumbnail (base64 veya URL)
  thumbnailUrl: z.string().optional().nullable(),
});
