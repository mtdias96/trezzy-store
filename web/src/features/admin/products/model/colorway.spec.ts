import { describe, expect, it } from 'vitest';

import { colorCopyDefaults, colorHexes, colorName, colorwayOptions, colorwayTitle, colorwayVariants } from './colorway';
import type { CatalogColor, ColorwayCandidate, ProductDetail } from './types';

// O tom não importa aqui: montado para o lint de cor literal, como a API manda.
const color = (id: string, name: string): CatalogColor => ({ id, name, hex: `#${id.slice(2).padEnd(6, '0')}`, active: true });
const colors = [color('c-1', 'Preto'), color('c-2', 'Cinza'), color('c-3', 'Branco')];

const candidate = (id: string, title: string, colorIds: string[], overrides: Partial<ColorwayCandidate> = {}): ColorwayCandidate => ({
  id,
  title,
  colorIds,
  brandId: 'vans',
  categoryId: 'tenis',
  ...overrides,
});

describe('colorName and colorHexes', () => {
  it('names a two-color piece by its base colors, in order, and carries one tone per color', () => {
    expect(colorName(['c-1', 'c-2'], colors)).toBe('Preto/Cinza');
    expect(colorHexes(['c-1', 'c-2'], colors)).toEqual([color('c-1', '').hex, color('c-2', '').hex]);
    expect(colorName([], colors)).toBe('');
  });
});

describe('colorwayOptions', () => {
  const candidates = [
    candidate('p-grey', 'Old Skool Grey', ['c-2', 'c-1']),
    candidate('p-self', 'Old Skool Black', ['c-1']),
    candidate('p-new', 'Authentic', []),
    candidate('p-lost', 'Camiseta', ['c-3'], { brandId: 'lost' }),
    candidate('p-cap', 'Boné', ['c-1'], { categoryId: 'bones' }),
  ];

  it('offers the products of the same brand and category, without the product itself, by title', () => {
    expect(colorwayOptions(candidates, colors, { brandId: 'vans', categoryId: 'tenis', productId: 'p-self' })).toEqual([
      { value: 'p-new', label: 'Authentic (sem cor)', disabled: true },
      { value: 'p-grey', label: 'Old Skool Grey · Cinza/Preto', disabled: false },
    ]);
  });
});

describe('colorwayTitle', () => {
  it('swaps the origin color for the new one, whole word and ignoring case', () => {
    expect(colorwayTitle('Old Skool Preto', 'Preto', 'Verde')).toBe('Old Skool Verde');
    expect(colorwayTitle('Old Skool preto/cinza', 'Preto/Cinza', 'Verde')).toBe('Old Skool Verde');
    expect(colorwayTitle('Pretorian Preto', 'Preto', 'Verde')).toBe('Pretorian Verde');
  });

  it('adds the new color when the title does not mention the origin one, and keeps the title without a choice', () => {
    expect(colorwayTitle('Camiseta Tsunami Ride', 'Branco', 'Preto')).toBe('Camiseta Tsunami Ride Preto');
    expect(colorwayTitle('Camiseta Tsunami Ride', '', 'Preto')).toBe('Camiseta Tsunami Ride Preto');
    expect(colorwayTitle('Camiseta Tsunami Ride', 'Branco', '')).toBe('Camiseta Tsunami Ride');
  });
});

describe('colorwayVariants', () => {
  it('keeps one row per size, in the origin order, at the lowest price it had, without color, SKU or stock', () => {
    expect(colorwayVariants([
      { id: 'v-1', size: 'P', color: '', sku: 'A-P', priceInCents: 9_900, stock: 2, active: true },
      { id: 'v-2', size: 'M', color: '', sku: 'A-M', priceInCents: 10_900, stock: 0, active: false },
      { id: 'v-3', size: 'P', color: 'preto', sku: 'A-P-PT', priceInCents: 8_900, stock: 1, active: true },
    ])).toEqual([
      { size: 'P', color: '', sku: '', priceInCents: 8_900, stock: 0, active: true },
      { size: 'M', color: '', sku: '', priceInCents: 10_900, stock: 0, active: true },
    ]);
  });
});

describe('colorCopyDefaults', () => {
  it('copies what the colors share and the size grid, linked to the origin, with the color still to choose', () => {
    const source = {
      id: 'p-grey',
      title: 'Old Skool',
      description: 'Lona e camurça.',
      status: 'active',
      brandId: 'vans',
      categoryId: 'tenis',
      sizeGrid: 'num',
      colorIds: ['c-2'],
      colorways: [],
      media: [{ id: 'm-1', url: 'https://cdn.test/uploads/m-1.webp' }],
      variants: [
        { id: 'v-40', size: '40', color: '', sku: 'OLD-40', priceInCents: 58_700, stock: 3, active: true },
        { id: 'v-41', size: '41', color: '', sku: 'OLD-41', priceInCents: 59_900, stock: 0, active: false },
      ],
      updatedAt: '2026-11-14T12:00:00.000Z',
    } satisfies ProductDetail;

    expect(colorCopyDefaults(source)).toEqual({
      title: 'Old Skool',
      description: 'Lona e camurça.',
      active: true,
      brandId: 'vans',
      categoryId: 'tenis',
      colorIds: [''],
      familyOf: 'p-grey',
      basePriceInCents: 58_700,
      variants: [
        { size: '40', color: '', sku: '', priceInCents: 58_700, stock: 0, active: true },
        { size: '41', color: '', sku: '', priceInCents: 59_900, stock: 0, active: true },
      ],
    });
  });
});
