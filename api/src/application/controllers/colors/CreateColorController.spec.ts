import { describe, expect, it, vi } from 'vitest';

import { ValidationError } from '@application/errors/ValidationError';
import type { CreateColorUseCase } from '@application/useCases/colors/CreateColorUseCase';

import { CreateColorController } from './CreateColorController';

function makeSut() {
  const execute = vi.fn<CreateColorUseCase['execute']>().mockResolvedValue({ id: 'c-1' });
  const sut = new CreateColorController({ execute } as unknown as CreateColorUseCase);
  const request = (body: unknown) => ({ body, params: {}, queryParams: {}, accountId: 'admin-1', permissions: ['products:write' as const] });

  return { sut, execute, request };
}

describe('CreateColorController', () => {
  it('trims the name, lowercases the tone and answers 201 with the id', async () => {
    const { sut, execute, request } = makeSut();

    await expect(sut.execute(request({ name: ' Vinho ', hex: '#5C1A2B' }))).resolves.toEqual({ statusCode: 201, body: { id: 'c-1' } });
    expect(execute).toHaveBeenCalledWith({ name: 'Vinho', hex: '#5c1a2b' });
  });

  it.each([
    { name: 'Vinho', hex: 'red' },
    { name: 'Vinho', hex: '#fff' },
    { name: 'Vinho', hex: '#5c1a2b; background: url(x)' },
    { name: ' ', hex: '#5c1a2b' },
  ])('rejects %o, as the tone goes into the store style', async (body) => {
    const { sut, execute, request } = makeSut();

    await expect(sut.execute(request(body))).rejects.toBeInstanceOf(ValidationError);
    expect(execute).not.toHaveBeenCalled();
  });
});
