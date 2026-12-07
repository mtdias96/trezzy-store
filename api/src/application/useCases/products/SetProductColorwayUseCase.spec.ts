import { describe, expect, it, vi } from 'vitest';

import type { ColorwayProduct } from '@application/entities/colorway';
import { ErrorCode } from '@application/errors/ErrorCode';
import { ValidationError } from '@application/errors/ValidationError';
import type { DrizzleClient } from '@infra/database/drizzle/DrizzleClient';
import type { ColorRepository } from '@infra/database/repositories/ColorRepository';
import type { ProductFamilyRepository } from '@infra/database/repositories/ProductFamilyRepository';
import type { ProductRepository } from '@infra/database/repositories/ProductRepository';

import { SetProductColorwayUseCase } from './SetProductColorwayUseCase';

const black: ColorwayProduct = { id: 'p-black', brandId: 'vans', categoryId: 'tenis', familyId: null, colorIds: [] };
const grey: ColorwayProduct = { id: 'p-grey', brandId: 'vans', categoryId: 'tenis', familyId: null, colorIds: ['c-grey'] };
const member = (id: string, colorId: string) => ({ id, title: id, colorIds: [colorId], status: 'active' as const, coverKey: null });
const color = (id: string) => ({ id, name: id, hex: '#000000', active: id !== 'c-inactive' });

function makeSut(products: ColorwayProduct[]) {
  const productRepository = {
    findColorway: vi.fn<ProductRepository['findColorway']>((id) => Promise.resolve(products.find((item) => item.id === id) ?? null)),
    findFamilyMembers: vi.fn<ProductRepository['findFamilyMembers']>().mockResolvedValue([]),
    setColorway: vi.fn<ProductRepository['setColorway']>().mockResolvedValue(),
  };
  const productFamilyRepository = {
    create: vi.fn<ProductFamilyRepository['create']>().mockResolvedValue(),
    deleteIfAlone: vi.fn<ProductFamilyRepository['deleteIfAlone']>().mockResolvedValue(),
  };
  const colorRepository = {
    findByIds: vi.fn<ColorRepository['findByIds']>((ids) => Promise.resolve(new Map(ids.filter((id) => id !== 'c-unknown').map((id) => [id, color(id)])))),
  };
  const tx = {} as DrizzleClient.Transaction;
  const drizzle = { transaction: vi.fn((callback: (transaction: DrizzleClient.Transaction) => Promise<void>) => callback(tx)) };
  const sut = new SetProductColorwayUseCase(
    productRepository as unknown as ProductRepository,
    productFamilyRepository as unknown as ProductFamilyRepository,
    colorRepository as unknown as ColorRepository,
    drizzle as unknown as DrizzleClient,
  );

  return { sut, productRepository, productFamilyRepository, tx };
}

describe('SetProductColorwayUseCase', () => {
  it('links two products without a family into a new one, with the chosen colors', async () => {
    const { sut, productRepository, productFamilyRepository, tx } = makeSut([black, grey]);

    await sut.execute({ productId: 'p-black', colorIds: ['c-black', 'c-green'], familyOf: 'p-grey' });

    const [familyId] = productFamilyRepository.create.mock.calls[0]!;
    expect(productRepository.setColorway).toHaveBeenCalledWith('p-grey', { familyId, colorIds: ['c-grey'] }, tx);
    expect(productRepository.setColorway).toHaveBeenCalledWith('p-black', { familyId, colorIds: ['c-black', 'c-green'] }, tx);
  });

  it('changes the color and keeps the family when familyOf is left out', async () => {
    const { sut, productRepository, productFamilyRepository } = makeSut([{ ...black, familyId: 'family-1', colorIds: ['c-black'] }]);
    productRepository.findFamilyMembers.mockResolvedValue([member('p-black', 'c-black'), member('p-grey', 'c-grey')]);

    await sut.execute({ productId: 'p-black', colorIds: ['c-green'] });

    expect(productRepository.setColorway).toHaveBeenCalledWith('p-black', { familyId: 'family-1', colorIds: ['c-green'] }, expect.anything());
    expect(productFamilyRepository.create).not.toHaveBeenCalled();
    expect(productFamilyRepository.deleteIfAlone).not.toHaveBeenCalled();
  });

  it('leaves the family and dissolves it when a single color remains', async () => {
    const { sut, productRepository, productFamilyRepository, tx } = makeSut([{ ...black, familyId: 'family-1', colorIds: ['c-black'] }]);

    await sut.execute({ productId: 'p-black', colorIds: ['c-black'], familyOf: null });

    expect(productRepository.setColorway).toHaveBeenCalledWith('p-black', { familyId: null, colorIds: ['c-black'] }, tx);
    expect(productFamilyRepository.deleteIfAlone).toHaveBeenCalledWith('family-1', tx);
  });

  it('checks the color against the other products of the model only, not the product itself', async () => {
    const { sut, productRepository } = makeSut([{ ...black, familyId: 'family-1', colorIds: ['c-black'] }]);
    productRepository.findFamilyMembers.mockResolvedValue([member('p-black', 'c-black'), member('p-grey', 'c-grey')]);

    await expect(sut.execute({ productId: 'p-black', colorIds: ['c-black'] })).resolves.toBeUndefined();
    await expect(sut.execute({ productId: 'p-black', colorIds: ['c-grey'] })).rejects.toBeInstanceOf(ValidationError);
  });

  it('answers NOT_FOUND for an unknown product and writes nothing', async () => {
    const { sut, productRepository } = makeSut([]);

    await expect(sut.execute({ productId: 'p-x', colorIds: [] })).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
    expect(productRepository.setColorway).not.toHaveBeenCalled();
  });

  it.each([
    ['a product of another category', [black, { ...grey, categoryId: 'camisetas' }], { colorIds: ['c-black'], familyOf: 'p-grey' }, 'familyOf'],
    ['a color outside the catalog', [black], { colorIds: ['c-unknown'] }, 'colorIds.0'],
    ['an inactive color', [black], { colorIds: ['c-inactive'] }, 'colorIds.0'],
    ['the same color twice', [black], { colorIds: ['c-black', 'c-black'] }, 'colorIds.1'],
  ])('rejects %s before writing', async (_case, products, request, field) => {
    const { sut, productRepository } = makeSut(products);

    const error = await sut.execute({ productId: 'p-black', ...request }).catch((caught: unknown) => caught);

    expect((error as ValidationError).issues.map((issue) => issue.field)).toEqual([field]);
    expect(productRepository.setColorway).not.toHaveBeenCalled();
  });
});
