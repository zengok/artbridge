import { z } from 'zod';

export const createCommentSchema = z.object({
  body: z.object({
    content: z.string()
      .min(1, 'Yorum boş olamaz')
      .max(1000, 'Yorum çok uzun')
      .transform(val => val.replace(/\s+/g, ' ').trim()), // Replace multiple spaces with one, trim edges
    parentId: z.string().uuid('Geçersiz parent ID').optional(),
  })
});
