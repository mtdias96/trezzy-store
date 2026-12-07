import { describe, expect, it } from 'vitest';

import {
  colorIdsOf,
  colorIssues,
  type ColorwayProduct,
  familyLinkIssues,
  familySwatch,
  PRODUCT_MAX_COLORS,
  sameColor,
  siblingsOf,
  toSwatch,
} from './colorway';

const target: ColorwayProduct = { id: 'p-grey', brandId: 'vans', categoryId: 'tenis', familyId: null, colorIds: ['c-grey'] };
const product = { id: 'p-black', brandId: 'vans', categoryId: 'tenis' };
const swatch = (id: string, name: string, active = true) => ({ id, name, hex: `#${id.slice(2, 3).repeat(6)}`, active });
const known = new Map([swatch('c-black', 'Preto'), swatch('c-grey', 'Cinza'), swatch('c-green', 'Verde'), swatch('c-old', 'Antiga', false)].map((color) => [color.id, color]));
const fields = (issues: { field: string }[]) => issues.map(({ field }) => field);

describe('toSwatch and familySwatch', () => {
  it('names a two-color piece by its base colors and carries the tones in order', () => {
    expect(toSwatch({ colorIds: [] }, known)).toBeNull();
    expect(toSwatch({ colorIds: ['c-black'] }, known)).toEqual({ name: 'Preto', hexes: ['#bbbbbb'] });
    expect(familySwatch({ colorIds: ['c-black', 'c-grey'] }, known)).toEqual({ name: 'Preto/Cinza', hexes: ['#bbbbbb', '#gggggg'] });
  });

  it('treats a color missing from the catalog, or a family product without one, as a programming error', () => {
    expect(() => familySwatch({ colorIds: ['c-x'] }, known)).toThrow('c-x');
    expect(() => toSwatch({ colorIds: ['c-black', 'c-x'] }, known)).toThrow('c-x');
    expect(() => familySwatch({ colorIds: [] }, known)).toThrow();
  });
});

describe('colorIdsOf', () => {
  it('collects the distinct catalog ids of several products', () => {
    expect(colorIdsOf({ colorIds: ['c-black', 'c-grey'] }, { colorIds: ['c-grey'] }, { colorIds: [] })).toEqual(['c-black', 'c-grey']);
  });
});

describe('sameColor', () => {
  it('compares the whole list in order, so "Preto" and "Preto/Cinza" differ, and so do "Preto/Cinza" and "Cinza/Preto"', () => {
    expect(sameColor({ colorIds: ['c-black'] }, { colorIds: ['c-black'] })).toBe(true);
    expect(sameColor({ colorIds: ['c-black'] }, { colorIds: ['c-black', 'c-grey'] })).toBe(false);
    expect(sameColor({ colorIds: ['c-black', 'c-grey'] }, { colorIds: ['c-grey', 'c-black'] })).toBe(false);
  });
});

describe('siblingsOf', () => {
  const members = [{ id: 'p-grey', colorIds: ['c-grey'] }, { id: 'p-black', colorIds: ['c-black'] }];

  it('is only the origin when its family does not exist yet, and the other members otherwise', () => {
    expect(siblingsOf(target, members, 'p-black')).toEqual([target]);
    expect(siblingsOf({ ...target, familyId: 'family-1' }, members, 'p-black')).toEqual([members[0]]);
  });
});

describe('familyLinkIssues', () => {
  it('accepts a product with a color, of the same brand and category', () => {
    expect(familyLinkIssues(product, target)).toEqual([]);
  });

  it.each([
    ['a missing product', null],
    ['the product itself', { ...target, id: 'p-black' }],
    ['another brand', { ...target, brandId: 'lost' }],
    ['another category', { ...target, categoryId: 'camisetas' }],
    ['a product without a color', { ...target, colorIds: [] }],
  ])('rejects %s on familyOf', (_case, found) => {
    expect(fields(familyLinkIssues(product, found))).toEqual(['familyOf']);
  });
});

describe('colorIssues', () => {
  const siblings = [{ id: 'p-grey', colorIds: ['c-grey'] }];

  it('asks nothing of a product without a color and outside a family', () => {
    expect(colorIssues({ colorIds: [] }, known, null)).toEqual([]);
  });

  it.each([
    ['a color outside the catalog', ['c-x'], 'colorIds.0'],
    ['an inactive color', ['c-old'], 'colorIds.0'],
    ['an inactive second color', ['c-black', 'c-old'], 'colorIds.1'],
    ['a second color outside the catalog', ['c-black', 'c-x'], 'colorIds.1'],
    ['the same color twice', ['c-black', 'c-black'], 'colorIds.1'],
  ])('rejects %s', (_case, colorIds, field) => {
    expect(fields(colorIssues({ colorIds }, known, null))).toEqual([field]);
  });

  it(`rejects more than ${PRODUCT_MAX_COLORS} colors before looking them up`, () => {
    expect(fields(colorIssues({ colorIds: ['c-black', 'c-grey', 'c-green'] }, known, null))).toEqual(['colorIds']);
  });

  it('requires a color in a family, and a combination no other product of the model has', () => {
    expect(fields(colorIssues({ colorIds: [] }, known, siblings))).toEqual(['colorIds']);
    expect(fields(colorIssues({ colorIds: ['c-grey'] }, known, siblings))).toEqual(['colorIds']);
    expect(colorIssues({ colorIds: ['c-grey', 'c-green'] }, known, siblings)).toEqual([]);
    expect(colorIssues({ colorIds: ['c-black'] }, known, siblings)).toEqual([]);
  });
});
