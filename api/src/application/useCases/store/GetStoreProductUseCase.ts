import { Injectable } from '@kernel/decorators/Injectable';
import { colorIdsOf, familySwatch, type Swatch, toSwatch } from '@application/entities/colorway';
import { sortVariants } from '@application/entities/sizeGrids';
import { compareSizes, type Storefront, storePricing } from '@application/entities/storefront';
import { ApplicationError } from '@application/errors/ApplicationError';
import { ErrorCode } from '@application/errors/ErrorCode';
import { ColorRepository } from '@infra/database/repositories/ColorRepository';
import { ProductRepository } from '@infra/database/repositories/ProductRepository';
import { MediaStorageGateway } from '@infra/gateways/MediaStorageGateway';

const byName = new Intl.Collator('pt-BR', { sensitivity: 'base' });

@Injectable()
export class GetStoreProductUseCase {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly colorRepository: ColorRepository,
    private readonly mediaStorageGateway: MediaStorageGateway,
  ) {}

  async execute(input: GetStoreProductUseCase.Input): Promise<GetStoreProductUseCase.Output> {
    const product = await this.productRepository.findStorefrontBySlug(input.slug);

    // Rascunho, inativo e arquivado respondem como inexistentes: a vitrine não revela o que não publicou.
    if (!product) {
      throw new ApplicationError(ErrorCode.NOT_FOUND, 'Product not found.');
    }

    const { id, slug, title, description, brandName, categorySlug, grid, familyId, priceInCents, variants, mediaKeys } = product;
    const imageUrls = mediaKeys.map((key) => this.mediaStorageGateway.getPublicUrl(key));
    const sizes = [...new Set(variants.map(({ size }) => size))].sort(compareSizes);
    const members = familyId ? await this.productRepository.findStorefrontColorways(familyId) : [];
    const catalog = await this.colorRepository.findByIds(colorIdsOf(product, ...members));
    const storeVariants = sortVariants(grid, variants).map(({ id: variantId, color, size, stock }) => ({
      id: variantId,
      color,
      size,
      inStock: stock > 0,
    }));
    // Em ordem alfabética do nome da cor, a atual incluída: o seletor mostra a fileira inteira.
    const colorways = members
      .map(({ slug: memberSlug, coverKey, inStock, ...memberColor }) => ({
        slug: memberSlug,
        color: familySwatch(memberColor, catalog),
        coverUrl: coverKey ? this.mediaStorageGateway.getPublicUrl(coverKey) : null,
        inStock,
        current: memberSlug === slug,
      }))
      .sort((first, second) => byName.compare(first.color.name, second.color.name));

    return {
      id,
      slug,
      title,
      description,
      brandName,
      categorySlug,
      priceInCents,
      ...storePricing(priceInCents),
      imageUrls,
      sizes,
      variants: storeVariants,
      color: toSwatch(product, catalog),
      colorways,
    };
  }
}

export namespace GetStoreProductUseCase {
  export type Input = {
    slug: string;
  };

  export type Output = Storefront.Pricing & {
    id: string;
    slug: string;
    title: string;
    description: string;
    brandName: string;
    categorySlug: string;
    priceInCents: number;
    imageUrls: string[];
    sizes: string[];
    variants: { id: string; color: string; size: string; inStock: boolean }[];
    color: Swatch | null;
    colorways: Colorway[];
  };

  export type Colorway = {
    slug: string;
    color: Swatch;
    coverUrl: string | null;
    inStock: boolean;
    current: boolean;
  };
}
