import { randomUUID } from 'node:crypto';

import { Injectable } from '@kernel/decorators/Injectable';
import { colorIssues, type ColorwayProduct, familyLinkIssues, siblingsOf } from '@application/entities/colorway';
import { ApplicationError } from '@application/errors/ApplicationError';
import { ErrorCode } from '@application/errors/ErrorCode';
import { ValidationError } from '@application/errors/ValidationError';
import { DrizzleClient } from '@infra/database/drizzle/DrizzleClient';
import { ColorRepository } from '@infra/database/repositories/ColorRepository';
import { ProductFamilyRepository } from '@infra/database/repositories/ProductFamilyRepository';
import { ProductRepository } from '@infra/database/repositories/ProductRepository';

// A família onde o produto termina. O produto de origem ainda sem família ganha uma nova.
function destinationFamily(product: ColorwayProduct, familyOf: string | null | undefined, target: ColorwayProduct | null): string | null {
  if (familyOf === undefined) {
    return product.familyId;
  }

  if (!target) {
    return null;
  }

  return target.familyId ?? randomUUID();
}

@Injectable()
export class SetProductColorwayUseCase {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly productFamilyRepository: ProductFamilyRepository,
    private readonly colorRepository: ColorRepository,
    private readonly drizzle: DrizzleClient,
  ) {}

  async execute({ productId, colorIds, familyOf }: SetProductColorwayUseCase.Input): Promise<void> {
    const [product, target, catalog] = await Promise.all([
      this.productRepository.findColorway(productId),
      familyOf ? this.productRepository.findColorway(familyOf) : null,
      this.colorRepository.findByIds(colorIds),
    ]);

    if (!product) {
      throw new ApplicationError(ErrorCode.NOT_FOUND, 'Product not found.');
    }

    const familyIssues = familyOf ? familyLinkIssues(product, target) : [];

    if (familyIssues.length > 0) {
      throw new ValidationError(familyIssues);
    }

    const familyId = destinationFamily(product, familyOf, target);
    const siblings = familyId === null ? null : await this.siblingsIn(familyId, product, target);
    const issues = colorIssues({ colorIds }, catalog, siblings);

    if (issues.length > 0) {
      throw new ValidationError(issues);
    }

    await this.drizzle.transaction(async (tx) => {
      if (target && familyId && target.familyId === null) {
        await this.productFamilyRepository.create(familyId, tx);
        await this.productRepository.setColorway(target.id, { familyId, colorIds: target.colorIds }, tx);
      }

      await this.productRepository.setColorway(product.id, { familyId, colorIds }, tx);

      if (product.familyId && product.familyId !== familyId) {
        await this.productFamilyRepository.deleteIfAlone(product.familyId, tx);
      }
    });
  }

  // Sem familyOf, o produto fica na própria família: ele mesmo é a origem.
  private async siblingsIn(familyId: string, product: ColorwayProduct, target: ColorwayProduct | null) {
    const origin = target ?? product;

    return siblingsOf(origin, origin.familyId === null ? [] : await this.productRepository.findFamilyMembers(familyId), product.id);
  }
}

export namespace SetProductColorwayUseCase {
  export type Input = {
    productId: string;
    colorIds: string[];
    // undefined: fica na família atual. null: sai dela. Um id: entra na família desse produto.
    familyOf?: string | null;
  };
}
