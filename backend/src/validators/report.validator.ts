import { z } from 'zod';

export const reportSchema = z.object({
  body: z.object({
    reason: z.enum(['SPAM', 'INAPPROPRIATE', 'VIOLENCE', 'HARASSMENT', 'COPYRIGHT', 'MISLEADING', 'OTHER']),
    details: z.string().max(500, 'Detaylar en fazla 500 karakter olabilir').optional()
  })
});
