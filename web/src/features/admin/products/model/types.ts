import type { SizeGridId } from './variants';

export type SelectOption = {
  value: string;
  label: string;
};

// Os status da coluna `products.status` da API.
export type ProductStatus = 'draft' | 'active' | 'inactive' | 'archived';

export type StockLevel = 'in-stock' | 'low' | 'out';

export type ProductVariant = {
  id: string;
  size: string;
  color: string;
  sku: string;
  priceInCents: number;
  stock: number;
  active: boolean;
};

export type ProductMediaFile = {
  id: string;
  url: string;
};

export type ProductDetail = {
  id: string;
  title: string;
  description: string;
  status: ProductStatus;
  brandId: string;
  categoryId: string;
  sizeGrid: SizeGridId;
  // Do catálogo, a cor principal primeiro. Vazia: produto sem cor.
  colorIds: readonly string[];
  // As outras cores do mesmo modelo, sem o próprio produto.
  colorways: readonly ProductColorway[];
  media: readonly ProductMediaFile[];
  variants: readonly ProductVariant[];
  updatedAt: string;
};

export type ProductColorway = {
  id: string;
  title: string;
  colorIds: readonly string[];
  status: ProductStatus;
  coverUrl: string | null;
};

export type ColorwayCandidate = {
  id: string;
  title: string;
  colorIds: readonly string[];
  brandId: string;
  categoryId: string;
};

// Uma cor do catálogo (GET /admin/colors). Inativa não entra em produto novo, mas o produto que já a tem a mostra.
export type CatalogColor = {
  id: string;
  name: string;
  hex: string;
  active: boolean;
};

// O produto na lista: sem descrição e sem galeria, só com a capa.
export type ProductSummary = Pick<ProductDetail, 'id' | 'title' | 'status' | 'brandId' | 'categoryId' | 'variants' | 'updatedAt'> & {
  coverUrl: string | null;
};

// A grade é da categoria, e o produto a herda (coluna `categories.grid` da API).
export type CategoryOption = SelectOption & {
  grid: SizeGridId;
};

export type ProductListItem = {
  id: string;
  title: string;
  brandId: string;
  brand: string;
  categoryId: string;
  category: string;
  status: ProductStatus;
  skus: readonly string[];
  variantsCount: number;
  totalStock: number;
  stockLevel: StockLevel;
  minPriceInCents: number | null;
  maxPriceInCents: number | null;
  coverUrl: string | null;
  updatedAt: string;
};
