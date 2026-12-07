import type { ProductFormInput } from './schema';
import type { CatalogColor, ColorwayCandidate, ProductDetail, ProductVariant, SelectOption } from './types';

// O mesmo limite da API: "Preto/Cinza" é a combinação de duas cores base.
export const PRODUCT_MAX_COLORS = 2;

export type ColorwayOption = SelectOption & {
  // Sem cor, a API recusa a ligação: a opção aparece, mas não dá para escolher.
  disabled: boolean;
};

const byTitle = new Intl.Collator('pt-BR', { sensitivity: 'base' });

// "Preto" ou "Preto/Cinza", na ordem das cores. Vazio: produto sem cor.
export function colorName(colorIds: readonly string[], colors: readonly CatalogColor[]): string {
  return colorIds.flatMap((colorId) => colors.find(({ id }) => id === colorId)?.name ?? []).join('/');
}

export function colorHexes(colorIds: readonly string[], colors: readonly CatalogColor[]): string[] {
  return colorIds.flatMap((colorId) => colors.find(({ id }) => id === colorId)?.hex ?? []);
}

// "Mesmo modelo de": só produtos da mesma marca e categoria (a grade continua a mesma na troca de cor).
export function colorwayOptions(
  candidates: readonly ColorwayCandidate[],
  colors: readonly CatalogColor[],
  { brandId, categoryId, productId }: { brandId: string; categoryId: string; productId: string | null },
): ColorwayOption[] {
  return candidates
    .filter((candidate) => candidate.id !== productId && candidate.brandId === brandId && candidate.categoryId === categoryId)
    .sort((a, b) => byTitle.compare(a.title, b.title))
    .map(({ id, title, colorIds }) => {
      const name = colorName(colorIds, colors);

      return { value: id, label: name === '' ? `${title} (sem cor)` : `${title} · ${name}`, disabled: name === '' };
    });
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// O título da cor nova: troca o nome da cor de origem pelo da nova ("Old Skool Preto" → "Old Skool Verde") ou, se o
// título não cita a cor, acrescenta o nome dela, porque a API recusa o mesmo título na mesma marca.
export function colorwayTitle(sourceTitle: string, sourceColor: string, nextColor: string): string {
  if (nextColor === '') {
    return sourceTitle;
  }

  const mention = sourceColor === '' ? null : new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(sourceColor)}(?![\\p{L}\\p{N}])`, 'iu');

  return mention?.test(sourceTitle) ? sourceTitle.replace(mention, nextColor) : `${sourceTitle} ${nextColor}`;
}

// A grade da cor nova: os tamanhos da origem, na ordem dela, cada um com o menor preço que tinha lá. Sem cor na
// variante (a cor é do produto), sem SKU (a API gera) e sem estoque.
export function colorwayVariants(source: readonly ProductVariant[]): ProductFormInput['variants'] {
  const priceBySize = new Map<string, number>();

  for (const { size, priceInCents } of source) {
    priceBySize.set(size, Math.min(priceBySize.get(size) ?? priceInCents, priceInCents));
  }

  return [...priceBySize].map(([size, priceInCents]) => ({ size, color: '', sku: '', priceInCents, stock: 0, active: true }));
}

// "Cadastrar outra cor": o novo produto nasce ligado ao de origem, com a grade dela. A cor fica por escolher, e o
// título acompanha a escolha (`colorwayTitle`).
export function colorCopyDefaults(source: ProductDetail): ProductFormInput {
  const prices = source.variants.map(({ priceInCents }) => priceInCents);

  return {
    title: source.title,
    description: source.description,
    active: true,
    brandId: source.brandId,
    categoryId: source.categoryId,
    colorIds: [''],
    familyOf: source.id,
    basePriceInCents: prices.length > 0 ? Math.min(...prices) : 0,
    variants: colorwayVariants(source.variants),
  };
}
