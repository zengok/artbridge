import { z } from 'zod';
import { ArtCategory } from '@prisma/client';

export const updateProfileSchema = z.object({
  body: z.object({
    displayName: z.string().min(2, 'İsim en az 2 karakter olmalıdır').max(100, 'İsim en fazla 100 karakter olabilir').optional(),
    username: z.string()
      .min(3, 'Kullanıcı adı en az 3 karakter olmalıdır')
      .max(50, 'Kullanıcı adı en fazla 50 karakter olabilir')
      .regex(/^[a-zA-Z0-9_]+$/, 'Kullanıcı adı sadece harf, rakam ve alt çizgi içerebilir')
      .optional(),
    bio: z.string().max(500, 'Biyografi en fazla 500 karakter olabilir').optional(),
    artCategories: z.array(z.nativeEnum(ArtCategory)).max(3, 'En fazla 3 sanat kategorisi seçebilirsiniz').optional(),
  }),
});
