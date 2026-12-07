import { describe, expect, it, vi } from 'vitest';

import type { ListColorsUseCase } from '@application/useCases/colors/ListColorsUseCase';

import { ListColorsController } from './ListColorsController';

const request = { body: undefined, params: {}, queryParams: {}, accountId: 'admin-1', permissions: ['products:read' as const] };

describe('ListColorsController', () => {
  it('returns exactly the colors the use case gives', async () => {
    const colors = [{ id: 'c-1', name: 'Preto', hex: '#111014', active: true }];
    const listColorsUseCase = { execute: vi.fn<ListColorsUseCase['execute']>().mockResolvedValue({ colors }) };
    const sut = new ListColorsController(listColorsUseCase as unknown as ListColorsUseCase);

    await expect(sut.execute(request)).resolves.toEqual({ statusCode: 200, body: { colors } });
  });
});
