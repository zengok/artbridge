import { z } from 'zod';
import { ArtCategory } from '@prisma/client';

export const createPostSchema = z.object({
  body: z.object({
    title: z.string().min(3, 'Başlık en az 3 karakter olmalıdır').max(200, 'Başlık en fazla 200 karakter olabilir'),
    description: z.string().max(2000, 'Açıklama en fazla 2000 karakter olabilir').optional(),
    category: z.nativeEnum(ArtCategory),
    mediaUrls: z.array(z.string().url('Geçersiz medya URL')).min(1, 'En az 1 medya yüklenmelidir').max(10, 'En fazla 10 medya yüklenebilir'),
    thumbnailUrl: z.string().url('Geçersiz küçük resim URL').optional(),
  }),
});

export const updatePostSchema = z.object({
  body: z.object({
    title: z.string().min(3, 'Başlık en az 3 karakter olmalıdır').max(200, 'Başlık en fazla 200 karakter olabilir').optional(),
    description: z.string().max(2000, 'Açıklama en fazla 2000 karakter olabilir').optional(),
  }),
});
