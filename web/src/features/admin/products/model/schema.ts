import * as z from 'zod';

import { HEX_COLOR } from '@/lib/color';

import { PRODUCT_MAX_COLORS } from './colorway';
import { MEDIA_ACCEPTED_TYPES, MEDIA_MAX_BYTES, PRODUCT_MAX_MEDIA } from './media';

// Os mesmos limites da tabela `media` da API: o pedido de upload é recusado antes de chegar a ela.
export const mediaUploadSchema = z.object({
  contentType: z.enum(MEDIA_ACCEPTED_TYPES),
  sizeBytes: z.number().int().positive().max(MEDIA_MAX_BYTES),
});

export type MediaUploadInput = z.infer<typeof mediaUploadSchema>;

export const mediaIdSchema = z.string().min(1);

const PG_INTEGER_MAX = 2_147_483_647;

const priceSchema = z.number().int().positive('Informe o preço.').max(PG_INTEGER_MAX);
const stockSchema = z.number({ error: 'Informe o estoque.' }).int('Use um número inteiro.').nonnegative('O estoque não pode ser negativo.').max(PG_INTEGER_MAX);

// O que o editor guarda enquanto o admin preenche. O preço base só serve de padrão para as variantes geradas.
const TITLE_NEEDS_TEXT = 'Use pelo menos uma letra ou um número.';
// Título vazio já tem o "Informe o título.": a regra só olha o que foi digitado.
const hasLetterOrNumber = (title: string) => title === '' || /[\p{L}\p{N}]/u.test(title);
const skuSchema = z
  .string()
  .trim()
  .toUpperCase()
  .max(64, 'Use até 64 caracteres.')
  .regex(/^([A-Z0-9]+(-[A-Z0-9]+)*)?$/, 'Use letras, números e hífens.');

const COLOR_REQUIRED = 'Escolha a cor: ela aparece no seletor da loja.';
const COLOR_REPEATED = 'Cor repetida neste produto.';

// Uma linha por cor, a principal primeiro. A primeira vazia e sozinha é o produto sem cor.
const colorSlotsSchema = z
  .array(z.string())
  .max(PRODUCT_MAX_COLORS)
  .superRefine((colorIds, ctx) => {
    const seen = new Set<string>();

    colorIds.forEach((colorId, index) => {
      if (colorId === '') {
        if (colorIds.length > 1) {
          ctx.addIssue({ code: 'custom', path: [index], message: 'Escolha a cor ou remova a linha.' });
        }

        return;
      }

      if (seen.has(colorId)) {
        ctx.addIssue({ code: 'custom', path: [index], message: COLOR_REPEATED });
      }

      seen.add(colorId);
    });
  });

const coloredWhenLinked = ({ colorIds, familyOf }: { colorIds: readonly string[]; familyOf: string | null }) =>
  familyOf === null || familyOf === '' || colorIds.some((colorId) => colorId !== '');

const colorIdsSchema = z
  .array(z.uuid())
  .max(PRODUCT_MAX_COLORS)
  .refine((colorIds) => new Set(colorIds).size === colorIds.length, COLOR_REPEATED);

function toColorIds(colorSlots: readonly string[]): string[] {
  return colorSlots.filter((colorId) => colorId !== '');
}

export const productFormSchema = z.object({
  title: z.string().trim().min(1, 'Informe o título.').max(120, 'Use até 120 caracteres.').refine(hasLetterOrNumber, TITLE_NEEDS_TEXT),
  description: z.string().trim().max(5000, 'Use até 5.000 caracteres.'),
  active: z.boolean(),
  brandId: z.string().min(1, 'Escolha a marca.'),
  categoryId: z.string().min(1, 'Escolha a categoria.'),
  colorIds: colorSlotsSchema,
  // Id de um produto da mesma marca e categoria, ou '' para produto sem outras cores.
  familyOf: z.string(),
  basePriceInCents: z.number().int().nonnegative(),
  variants: z
    .array(z.object({
      size: z.string().min(1).max(10),
      color: z.string().max(40, 'Use até 40 caracteres.'),
      sku: skuSchema,
      priceInCents: priceSchema,
      stock: stockSchema,
      active: z.boolean(),
    }))
    .min(1, 'Gere pelo menos uma variante.')
    .max(100, 'Use até 100 variantes.'),
}).refine(coloredWhenLinked, { path: ['colorIds', 0], message: COLOR_REQUIRED });

export type ProductFormInput = z.input<typeof productFormSchema>;
export type ProductFormValues = z.output<typeof productFormSchema>;

// O corpo do POST /admin/products: a action valida de novo, porque Server Action é endpoint público.
export const productCreateSchema = z
  .object({
    title: z.string().trim().min(1, 'Informe o título.').max(120).refine(hasLetterOrNumber, TITLE_NEEDS_TEXT),
    description: z.string().trim().max(5000),
    status: z.enum(['draft', 'active']),
    brandId: z.uuid('Escolha a marca.'),
    categoryId: z.uuid('Escolha a categoria.'),
    colorIds: colorIdsSchema,
    familyOf: z.uuid().nullable(),
    variants: z
      .array(z.object({
        size: z.string().min(1).max(10),
        color: z.string().max(40),
        sku: skuSchema.pipe(z.string().min(1)).optional(),
        priceInCents: priceSchema,
        stock: stockSchema,
        active: z.boolean(),
      }))
      .min(1, 'Gere pelo menos uma variante.')
      .max(100),
    mediaIds: z.array(z.uuid()).max(PRODUCT_MAX_MEDIA, `Use até ${PRODUCT_MAX_MEDIA} fotos.`),
  })
  .refine(({ status, mediaIds }) => status !== 'active' || mediaIds.length > 0, {
    path: ['mediaIds'],
    message: 'Produto ativo precisa de pelo menos uma foto.',
  })
  .refine(coloredWhenLinked, { path: ['colorIds'], message: COLOR_REQUIRED });

export type ProductCreateInput = z.infer<typeof productCreateSchema>;

export function toProductCreateInput(values: ProductFormValues, mediaIds: readonly string[]): ProductCreateInput {
  return {
    title: values.title,
    description: values.description,
    status: values.active ? 'active' : 'draft',
    brandId: values.brandId,
    categoryId: values.categoryId,
    colorIds: toColorIds(values.colorIds),
    familyOf: values.familyOf === '' ? null : values.familyOf,
    variants: values.variants.map(({ size, color, sku, priceInCents, stock, active }) => ({
      size,
      color,
      sku: sku === '' ? undefined : sku,
      priceInCents,
      stock,
      active,
    })),
    mediaIds: [...mediaIds],
  };
}

// O corpo do PUT /admin/products/{id}/colorway.
export const colorwaySchema = z
  .object({
    colorIds: colorIdsSchema,
    // null: o produto sai da família (ou continua sem uma).
    familyOf: z.uuid().nullable(),
  })
  .refine(coloredWhenLinked, { path: ['colorIds'], message: COLOR_REQUIRED });

export type ColorwayInput = z.infer<typeof colorwaySchema>;

export function toColorwayInput({ colorIds, familyOf }: Pick<ProductFormValues, 'colorIds' | 'familyOf'>): ColorwayInput {
  return { colorIds: toColorIds(colorIds), familyOf: familyOf === '' ? null : familyOf };
}

// O corpo do POST /admin/colors ("+ Nova cor"): o nome e o tom do seletor do navegador.
export const colorCreateSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome da cor.').max(40, 'Use até 40 caracteres.'),
  hex: z.string().toLowerCase().regex(HEX_COLOR, 'Escolha o tom.'),
});

export type ColorCreateInput = z.infer<typeof colorCreateSchema>;
