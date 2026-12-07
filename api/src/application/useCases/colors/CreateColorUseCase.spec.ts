import { describe, expect, it, vi } from 'vitest';

import { ValidationError } from '@application/errors/ValidationError';
import type { ColorRepository } from '@infra/database/repositories/ColorRepository';

import { CreateColorUseCase } from './CreateColorUseCase';

function makeSut(nameTaken: boolean) {
  const colorRepository = {
    existsWithName: vi.fn<ColorRepository['existsWithName']>().mockResolvedValue(nameTaken),
    create: vi.fn<ColorRepository['create']>().mockResolvedValue('c-1'),
  };

  return { sut: new CreateColorUseCase(colorRepository as unknown as ColorRepository), colorRepository };
}

describe('CreateColorUseCase', () => {
  it('creates the color and returns its id', async () => {
    const { sut, colorRepository } = makeSut(false);

    await expect(sut.execute({ name: 'Vinho', hex: '#5c1a2b' })).resolves.toEqual({ id: 'c-1' });
    expect(colorRepository.create).toHaveBeenCalledWith({ name: 'Vinho', hex: '#5c1a2b' });
  });

  it('refuses a name the catalog already has, pointing to the field', async () => {
    const { sut, colorRepository } = makeSut(true);

    const error = await sut.execute({ name: 'preto', hex: '#000000' }).catch((caught: unknown) => caught);

    expect((error as ValidationError).issues).toEqual([{ field: 'name', error: 'A color with this name already exists.' }]);
    expect(colorRepository.create).not.toHaveBeenCalled();
  });
});
