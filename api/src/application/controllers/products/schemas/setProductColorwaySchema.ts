import * as z from 'zod';

import { idSchema } from '@application/contracts/idSchema';

import { colorIdsSchema } from './createProductSchema';

export const setProductColorwaySchema = z.object({
  colorIds: colorIdsSchema,
  // Ausente: fica na família atual. null: sai dela. Um id: entra na família desse produto.
  familyOf: idSchema.nullable().optional(),
});

export type SetProductColorwayBody = z.infer<typeof setProductColorwaySchema>;
