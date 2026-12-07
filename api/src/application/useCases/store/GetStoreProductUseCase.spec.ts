import { describe, expect, it, vi } from 'vitest';

import { ErrorCode } from '@application/errors/ErrorCode';
import type { ColorRepository } from '@infra/database/repositories/ColorRepository';
import type { ProductRepository } from '@infra/database/repositories/ProductRepository';
import type { MediaStorageGateway } from '@infra/gateways/MediaStorageGateway';

import { GetStoreProductUseCase } from './GetStoreProductUseCase';

const variant = (id: string, size: string, color: string, stock: number) => ({
  id,
  size,
  color,
  sku: `SKU-${id}`,
  priceInCents: 58_700,
  stock,
  active: true,
});

const detail: ProductRepository.StorefrontDetail = {
  id: 'p-1',
  slug: 'old-skool',
  title: 'Old Skool',
  description: 'Primeiro parágrafo.\n\nSegundo.',
  brandName: 'Vans',
  categorySlug: 'tenis',
  grid: 'num',
  familyId: null,
  colorIds: [],
  priceInCents: 58_700,
  variants: [variant('b-41', '41', 'branco', 0), variant('p-40', '40', 'preto', 2), variant('b-38', '38', 'branco', 0)],
  mediaKeys: ['uploads/a.webp', 'uploads/b.webp'],
};

function makeSut(product: ProductRepository.StorefrontDetail | null, colorways: ProductRepository.StorefrontColorway[] = []) {
  const productRepository = {
    findStorefrontBySlug: vi.fn<ProductRepository['findStorefrontBySlug']>().mockResolvedValue(product),
    findStorefrontColorways: vi.fn<ProductRepository['findStorefrontColorways']>().mockResolvedValue(colorways),
  };
  const catalog = [
    { id: 'c-black', name: 'Preto', hex: '#111014', active: true },
    { id: 'c-green', name: 'Verde', hex: '#0f6b37', active: true },
    { id: 'c-grey', name: 'Cinza', hex: '#c6c1d1', active: true },
  ];
  const colorRepository = {
    findByIds: vi.fn<ColorRepository['findByIds']>((ids) => Promise.resolve(new Map(catalog.filter(({ id }) => ids.includes(id)).map((color) => [color.id, color])))),
  };
  const mediaStorageGateway = { getPublicUrl: (key: string) => `https://cdn.test/${key}` };

  return new GetStoreProductUseCase(
    productRepository as unknown as ProductRepository,
    colorRepository as unknown as ColorRepository,
    mediaStorageGateway as unknown as MediaStorageGateway,
  );
}

describe('GetStoreProductUseCase', () => {
  it('returns the gallery, the pricing, the sizes in grid order and the variants by color, without the stock count', async () => {
    const sut = makeSut(detail);

    await expect(sut.execute({ slug: 'old-skool' })).resolves.toEqual({
      id: 'p-1',
      slug: 'old-skool',
      title: 'Old Skool',
      description: 'Primeiro parágrafo.\n\nSegundo.',
      brandName: 'Vans',
      categorySlug: 'tenis',
      priceInCents: 58_700,
      installments: { count: 10, valueInCents: 5_870 },
      pixPriceInCents: 52_830,
      imageUrls: ['https://cdn.test/uploads/a.webp', 'https://cdn.test/uploads/b.webp'],
      sizes: ['38', '40', '41'],
      variants: [
        { id: 'b-38', color: 'branco', size: '38', inStock: false },
        { id: 'b-41', color: 'branco', size: '41', inStock: false },
        { id: 'p-40', color: 'preto', size: '40', inStock: true },
      ],
      color: null,
      colorways: [],
    });
  });

  it('answers NOT_FOUND for a slug the store does not show', async () => {
    const sut = makeSut(null);

    await expect(sut.execute({ slug: 'rascunho' })).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
  });

  it('names a two-color product by its base colors and lists the model colors in alphabetical order', async () => {
    const sut = makeSut({ ...detail, familyId: 'family-1', colorIds: ['c-black', 'c-green'] }, [
      { slug: 'old-skool', colorIds: ['c-black', 'c-green'], coverKey: 'uploads/black.webp', inStock: true },
      { slug: 'old-skool-grey', colorIds: ['c-grey'], coverKey: null, inStock: false },
    ]);

    const product = await sut.execute({ slug: 'old-skool' });

    expect(product.color).toEqual({ name: 'Preto/Verde', hexes: ['#111014', '#0f6b37'] });
    expect(product.colorways).toEqual([
      { slug: 'old-skool-grey', color: { name: 'Cinza', hexes: ['#c6c1d1'] }, coverUrl: null, inStock: false, current: false },
      {
        slug: 'old-skool',
        color: { name: 'Preto/Verde', hexes: ['#111014', '#0f6b37'] },
        coverUrl: 'https://cdn.test/uploads/black.webp',
        inStock: true,
        current: true,
      },
    ]);
  });
});
