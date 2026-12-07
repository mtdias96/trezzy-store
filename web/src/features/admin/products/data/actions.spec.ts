import { revalidateTag } from 'next/cache';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { HttpError } from '@/lib/http';

import { createColor, createProduct, finishMediaUpload, setColorway, startMediaUpload } from './actions';
import {
  confirmMediaUpload,
  createColor as createColorRequest,
  createMediaUpload,
  createProduct as createProductRequest,
  setProductColorway,
} from './api';

vi.mock('@/config/env', () => ({ env: { API_URL: 'https://api.test' } }));
vi.mock('./api', () => ({
  createMediaUpload: vi.fn(),
  confirmMediaUpload: vi.fn(),
  createProduct: vi.fn(),
  setProductColorway: vi.fn(),
  createColor: vi.fn(),
}));
vi.mock('next/cache', () => ({ revalidateTag: vi.fn() }));
vi.mock('@/features/shared/auth/session/session', () => ({ requireAdminSession: vi.fn() }));

describe('startMediaUpload', () => {
  beforeEach(() => {
    vi.mocked(createMediaUpload).mockReset();
  });

  it('refuses a file the API would refuse, without calling it', async () => {
    await expect(startMediaUpload({ contentType: 'image/gif', sizeBytes: 1024 })).resolves.toEqual({
      ok: false,
      error: 'Use JPG, PNG ou WEBP de até 10 MB.',
    });
    expect(createMediaUpload).not.toHaveBeenCalled();
  });

  it('returns the media id and the presigned URL', async () => {
    vi.mocked(createMediaUpload).mockResolvedValue({ id: 'm1', uploadUrl: 'https://s3.example/m1' });

    await expect(startMediaUpload({ contentType: 'image/png', sizeBytes: 1024 })).resolves.toEqual({
      ok: true,
      data: { mediaId: 'm1', uploadUrl: 'https://s3.example/m1' },
    });
  });

  it('explains a failure from the API', async () => {
    vi.mocked(createMediaUpload).mockRejectedValue(new HttpError(503, null));

    await expect(startMediaUpload({ contentType: 'image/png', sizeBytes: 1024 })).resolves.toMatchObject({ ok: false });
  });
});

describe('finishMediaUpload', () => {
  it('confirms the upload with the API', async () => {
    vi.mocked(confirmMediaUpload).mockResolvedValue();

    await expect(finishMediaUpload('m1')).resolves.toEqual({ ok: true, data: undefined });
    expect(confirmMediaUpload).toHaveBeenCalledWith('m1');
  });
});

describe('createProduct', () => {
  const input = {
    title: 'Camiseta Lost Tsunami Ride',
    description: '',
    status: 'active',
    brandId: '0d9c3c8e-2f1a-4b6e-9a7d-1c2b3a4d5e6f',
    categoryId: '7a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
    colorIds: [],
    familyOf: null,
    variants: [{ size: 'P', color: '', priceInCents: 15990, stock: 2, active: true }],
    mediaIds: ['3f2b8c1d-4e5a-4b6c-9d7e-8f9a0b1c2d3e'],
  };

  beforeEach(() => {
    vi.mocked(createProductRequest).mockReset();
  });

  it('creates the product and invalidates the storefront catalog', async () => {
    vi.mocked(createProductRequest).mockResolvedValue({ id: 'p-1' });

    await expect(createProduct(null, input)).resolves.toEqual({ ok: true, data: undefined });
    expect(createProductRequest).toHaveBeenCalledWith(input);
    expect(revalidateTag).toHaveBeenCalledWith('catalog', 'max');
  });

  it('points to the fields the schema refuses, without calling the API', async () => {
    const result = await createProduct(null, { ...input, title: '', mediaIds: [] });

    expect(result).toMatchObject({ ok: false, fieldErrors: { title: ['Informe o título.'], mediaIds: ['Produto ativo precisa de pelo menos uma foto.'] } });
    expect(createProductRequest).not.toHaveBeenCalled();
  });

  it('translates the API validation errors to the same fields', async () => {
    vi.mocked(createProductRequest).mockRejectedValue(new HttpError(400, {
      error: {
        code: 'VALIDATION',
        message: [
          { field: 'variants.0.sku', error: 'SKU already in use.' },
          { field: 'mediaIds.0', error: 'Media is already in use.' },
          { field: 'title', error: 'Something new.' },
        ],
      },
    }));

    await expect(createProduct(null, input)).resolves.toEqual({
      ok: false,
      error: 'Revise os campos destacados.',
      fieldErrors: {
        'variants.0.sku': ['SKU já usado em outro produto.'],
        'mediaIds.0': ['Foto já usada em outro produto.'],
        title: ['Valor inválido.'],
      },
    });
  });

  it('explains a photo taken by another product at the same time', async () => {
    vi.mocked(createProductRequest).mockRejectedValue(
      new HttpError(409, { error: { code: 'CONFLICT', message: 'A photo is already in use by another product.' } }),
    );

    const result = await createProduct(null, input);

    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toContain('outro produto');
  });

  it('explains a title saved by another admin at the same time', async () => {
    vi.mocked(createProductRequest).mockRejectedValue(
      new HttpError(409, { error: { code: 'CONFLICT', message: 'A product with this title was just created.' } }),
    );

    const result = await createProduct(null, input);

    expect(!result.ok && result.error).toContain('título');
  });

  it('turns a size outside the category grid into a message with the grid', async () => {
    vi.mocked(createProductRequest).mockRejectedValue(new HttpError(400, {
      error: { code: 'VALIDATION', message: [{ field: 'variants.0.size', error: 'Size must be one of: PP, P, M, G, GG, XGG.' }] },
    }));

    await expect(createProduct(null, input)).resolves.toMatchObject({
      fieldErrors: { 'variants.0.size': ['Fora da grade da categoria (PP, P, M, G, GG, XGG).'] },
    });
  });

  it('says to try again when the API is down', async () => {
    vi.mocked(createProductRequest).mockRejectedValue(new HttpError(503, null));

    await expect(createProduct(null, input)).resolves.toEqual({
      ok: false,
      error: 'Não foi possível salvar agora. Tente de novo em instantes.',
    });
  });
});

describe('setColorway', () => {
  const PRODUCT_ID = '8f2e6a55-053c-4dff-bad6-6273abf947c5';
  const MODEL_ID = 'c185e409-c8b4-4a67-8631-fbec13410d30';
  const BLACK_ID = '5d1f0b7e-2c4a-4e8b-9f3d-6a7b8c9d0e1f';

  beforeEach(() => {
    vi.mocked(setProductColorway).mockReset();
    vi.mocked(revalidateTag).mockReset();
  });

  it('links the colors and invalidates the storefront catalog, where each color page lists the others', async () => {
    vi.mocked(setProductColorway).mockResolvedValue();

    await expect(setColorway(PRODUCT_ID, { colorIds: [BLACK_ID], familyOf: MODEL_ID })).resolves.toEqual({ ok: true, data: undefined });
    expect(setProductColorway).toHaveBeenCalledWith(PRODUCT_ID, { colorIds: [BLACK_ID], familyOf: MODEL_ID });
    expect(revalidateTag).toHaveBeenCalledWith('catalog', 'max');
  });

  it('asks for the color before calling the API', async () => {
    await expect(setColorway(PRODUCT_ID, { colorIds: [], familyOf: MODEL_ID })).resolves.toMatchObject({
      ok: false,
      fieldErrors: { colorIds: [expect.stringContaining('Escolha a cor')] },
    });
    expect(setProductColorway).not.toHaveBeenCalled();
  });

  it('translates the API refusal to the same field', async () => {
    vi.mocked(setProductColorway).mockRejectedValue(new HttpError(400, {
      error: { code: 'VALIDATION', message: [{ field: 'familyOf', error: 'Must be a product of the same brand and category.' }] },
    }));

    await expect(setColorway(PRODUCT_ID, { colorIds: [BLACK_ID], familyOf: MODEL_ID })).resolves.toMatchObject({
      ok: false,
      fieldErrors: { familyOf: ['Escolha um produto da mesma marca e categoria.'] },
    });
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});

describe('createColor', () => {
  const tone = (digits: string) => `#${digits}`;

  beforeEach(() => {
    vi.mocked(createColorRequest).mockReset();
  });

  it('returns the new color, active, so the form picks it without reloading the catalog', async () => {
    vi.mocked(createColorRequest).mockResolvedValue({ id: 'c-1' });

    await expect(createColor({ name: ' Vinho ', hex: tone('5C1A2B') })).resolves.toEqual({
      ok: true,
      data: { id: 'c-1', name: 'Vinho', hex: tone('5c1a2b'), active: true },
    });
    expect(createColorRequest).toHaveBeenCalledWith({ name: 'Vinho', hex: tone('5c1a2b') });
  });

  it('asks for the tone before calling the API', async () => {
    await expect(createColor({ name: 'Vinho', hex: '' })).resolves.toMatchObject({ ok: false, fieldErrors: { hex: ['Escolha o tom.'] } });
    expect(createColorRequest).not.toHaveBeenCalled();
  });

  it('points a name the catalog already has to the name field', async () => {
    vi.mocked(createColorRequest).mockRejectedValue(new HttpError(400, {
      error: { code: 'VALIDATION', message: [{ field: 'name', error: 'A color with this name already exists.' }] },
    }));

    await expect(createColor({ name: 'Preto', hex: tone('111014') })).resolves.toMatchObject({
      ok: false,
      fieldErrors: { name: ['Já existe uma cor com esse nome: escolha-a na lista.'] },
    });
  });
});
