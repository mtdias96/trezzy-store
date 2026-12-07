import * as z from 'zod';

export const createColorSchema = z.object({
  name: z.string().trim().min(1).max(40),
  // O tom vai para o `style` da loja: só #rrggbb entra, em minúsculas, como o check do banco pede.
  hex: z.string().trim().toLowerCase().regex(/^#[0-9a-f]{6}$/, 'Hex must be #rrggbb.'),
});

export type CreateColorBody = z.infer<typeof createColorSchema>;
