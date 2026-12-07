import type { ValidationError } from '@application/errors/ValidationError';

// Regras para a cor do produto e para ligar as cores de um mesmo modelo numa família (ADR-018 e ADR-020).

// Até duas: "Preto/Cinza" é a combinação de duas cores base, não uma cor cadastrada.
export const PRODUCT_MAX_COLORS = 2;

export type ProductColor = {
  // Do catálogo, em ordem: a primeira é a principal. Vazia: produto sem cor.
  colorIds: readonly string[];
};

export type ColorwayProduct = ProductColor & {
  id: string;
  brandId: string;
  categoryId: string;
  familyId: string | null;
};

export type ColorwaySibling = ProductColor & {
  id: string;
};

export type CatalogColor = {
  id: string;
  name: string;
  hex: string;
  // Cor inativa não entra em produto novo; o produto que já a tem continua válido.
  active: boolean;
};

export type Swatch = {
  // "Preto" ou "Preto/Cinza".
  name: string;
  // Um tom por cor, na ordem das cores.
  hexes: string[];
};

// Os ids de cor que uma lista de produtos usa, sem repetição: uma consulta ao catálogo para todos.
export function colorIdsOf(...products: readonly ProductColor[]): string[] {
  return [...new Set(products.flatMap(({ colorIds }) => colorIds))];
}

// A ordem conta: "Branco/Preto" e "Preto/Branco" são peças diferentes.
export function sameColor(a: ProductColor, b: ProductColor): boolean {
  return a.colorIds.length === b.colorIds.length && a.colorIds.every((colorId, index) => colorId === b.colorIds[index]);
}

// A amostra do produto a partir das cores base. null: produto sem cor.
export function toSwatch({ colorIds }: ProductColor, catalog: ReadonlyMap<string, CatalogColor>): Swatch | null {
  if (colorIds.length === 0) {
    return null;
  }

  const colors = colorIds.map((colorId) => {
    const color = catalog.get(colorId);

    // A FK é `restrict`: cor ausente do catálogo é erro de programação, não um caso a esconder.
    if (!color) {
      throw new Error(`Product color ${colorId} is missing from the catalog.`);
    }

    return color;
  });

  return { name: colors.map(({ name }) => name).join('/'), hexes: colors.map(({ hex }) => hex) };
}

// Produto em família sempre tem cor (products_family_color_check).
export function familySwatch(product: ProductColor, catalog: ReadonlyMap<string, CatalogColor>): Swatch {
  const swatch = toSwatch(product, catalog);

  if (!swatch) {
    throw new Error('A product in a family has no color.');
  }

  return swatch;
}

// As cores já na família de destino, sem o próprio produto. Família que ainda não existe tem só o produto de origem.
export function siblingsOf(
  target: ColorwayProduct,
  members: readonly ColorwaySibling[],
  productId: string | null,
): ColorwaySibling[] {
  return target.familyId === null ? [target] : members.filter(({ id }) => id !== productId);
}

// O produto de "mesmo modelo de". A marca e a categoria iguais mantêm a grade: o tamanho escolhido segue na troca.
export function familyLinkIssues(
  product: Pick<ColorwayProduct, 'brandId' | 'categoryId'> & { id: string | null },
  target: ColorwayProduct | null,
): ValidationError.Issue[] {
  if (!target) {
    return [{ field: 'familyOf', error: 'Product not found.' }];
  }

  if (target.id === product.id) {
    return [{ field: 'familyOf', error: 'A product cannot be linked to itself.' }];
  }

  if (target.brandId !== product.brandId || target.categoryId !== product.categoryId) {
    return [{ field: 'familyOf', error: 'Must be a product of the same brand and category.' }];
  }

  return target.colorIds.length === 0 ? [{ field: 'familyOf', error: 'The linked product has no color yet.' }] : [];
}

function catalogIssue(field: string, colorId: string, catalog: ReadonlyMap<string, CatalogColor>): ValidationError.Issue | null {
  const color = catalog.get(colorId);

  if (!color) {
    return { field, error: 'Color not found.' };
  }

  return color.active ? null : { field, error: 'Color is inactive.' };
}

// siblings: as outras cores da família, sem o próprio produto. null: produto fora de família.
export function colorIssues(
  { colorIds }: ProductColor,
  catalog: ReadonlyMap<string, CatalogColor>,
  siblings: readonly ColorwaySibling[] | null,
): ValidationError.Issue[] {
  if (colorIds.length > PRODUCT_MAX_COLORS) {
    return [{ field: 'colorIds', error: `A product has at most ${PRODUCT_MAX_COLORS} colors.` }];
  }

  const seen = new Set<string>();
  const issues = colorIds.flatMap((colorId, index) => {
    const field = `colorIds.${index}`;

    if (seen.has(colorId)) {
      return [{ field, error: 'Color is repeated in this product.' }];
    }

    seen.add(colorId);

    return catalogIssue(field, colorId, catalog) ?? [];
  });

  if (issues.length > 0 || siblings === null) {
    return issues;
  }

  if (colorIds.length === 0) {
    return [{ field: 'colorIds', error: 'Required for a product linked to other colors.' }];
  }

  const taken = siblings.some((sibling) => sameColor(sibling, { colorIds }));

  return taken ? [{ field: 'colorIds', error: 'Another product of this model already has this color.' }] : [];
}
