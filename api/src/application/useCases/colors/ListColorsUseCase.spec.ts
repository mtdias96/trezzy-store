import { describe, expect, it, vi } from 'vitest';

import type { ColorRepository } from '@infra/database/repositories/ColorRepository';

import { ListColorsUseCase } from './ListColorsUseCase';

describe('ListColorsUseCase', () => {
  it('sorts the colors by name in Portuguese, with accented letters in place', async () => {
    const colors = ['Verde', 'Âmbar', 'Branco'].map((name) => ({ id: name, name, hex: '#000000', active: true }));
    const colorRepository = { findAll: vi.fn<ColorRepository['findAll']>().mockResolvedValue(colors) };
    const sut = new ListColorsUseCase(colorRepository as unknown as ColorRepository);

    const result = await sut.execute();

    expect(result.colors.map(({ name }) => name)).toEqual(['Âmbar', 'Branco', 'Verde']);
  });
});
