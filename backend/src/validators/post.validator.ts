import { z } from 'zod';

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
  category: z.enum([
    'MUZIK',
    'TIYATRO',
    'RESIM',
    'DANS',
    'EDEBIYAT',
    'FOTOGRAF',
    'DIGER',
  ]),
  mediaUrls: z
    .array(z.string().url('Geçersiz URL'))
    .min(1, 'En az bir medya gerekli')
    .max(5, 'En fazla 5 medya yükleyebilirsiniz'),
  thumbnailUrl: z.string().url().optional().nullable(),
  mediaType: z.enum(['image', 'video']).optional(),
});
