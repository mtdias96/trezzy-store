import 'server-only';

import type { HomeBannerDto, HomeCollectionDto, HomeEditorialDto, ResalePanelDto } from './api';

// PRÉVIA (não commitar): banner de teste do carrossel, com a imagem em public/preview/, e as coleções do design, até
// as rotas existirem. O queries.ts importa daqui em vez do api.ts.

const BANNERS: HomeBannerDto[] = [
  {
    id: 'santa-cruz-classics',
    imageUrl: '/preview/banner-santa-cruz.webp',
    imageAlt: 'Santa Cruz: veja as novidades, as clássicas voltaram. Camisetas com a Screaming Hand em verde e azul.',
    href: '/produtos',
  },
];

export async function fetchHomeBanners(): Promise<HomeBannerDto[]> {
  return BANNERS;
}

const COLLECTIONS: HomeCollectionDto[] = [
  { id: 'runner-series', title: 'Runner Series', caption: 'Forte Athletics · 3 modelos', imageUrl: '/preview/cover-runner-series.webp', href: '/tenis' },
  { id: 'camisetas-boxy', title: 'Camisetas Boxy', caption: 'A partir de R$ 189,90', imageUrl: '/preview/cover-camisetas-boxy.webp', href: '/roupas/camisetas' },
  { id: 'skate', title: 'Skate', caption: 'Tênis de skate', imageUrl: '/preview/cover-skate.webp', href: '/tenis' },
  { id: 'lentes-de-metal', title: 'Lentes de metal', caption: 'UV400 · Lente Crua', imageUrl: '/preview/cover-lentes-de-metal.webp', href: '/oculos' },
  { id: 'bones', title: 'Bonés', caption: 'Aba curva e aba reta', imageUrl: '/preview/cover-bones.webp', href: '/acessorios/bones' },
];

export async function fetchHomeCollections(): Promise<HomeCollectionDto[]> {
  return COLLECTIONS;
}

const EDITORIAL: HomeEditorialDto = {
  badge: 'Editorial · Óculos',
  eyebrow: 'Lente Crua',
  title: 'Ver a cidade sem filtro',
  description: 'Coleção Órbita, da Lente Crua: metal escovado, lente mineral e UV400. Pra quem passa o dia na rua.',
  highlights: [
    { value: 'UV400', label: 'Proteção' },
    { value: 'Mineral', label: 'Lente' },
    { value: 'Metal', label: 'Escovado' },
  ],
  imageUrl: '/preview/editorial-oculos.webp',
  imageAlt: 'Rapaz de óculos escuros aviador de metal no meio da multidão.',
  linkLabel: 'Explorar óculos',
  href: '/oculos',
};

export async function fetchHomeEditorial(): Promise<HomeEditorialDto | null> {
  return EDITORIAL;
}

// O segundo painel não aparece aberto nos prints: o título e o texto dele são provisórios.
const RESALE_PANELS: ResalePanelDto[] = [
  { id: 'revenda-oficial', eyebrow: 'Revenda oficial', title: 'Sua loja com selo Trezzy', description: 'Expositor, sacolas e fotos oficiais pra sua vitrine conversar com a nossa.', imageUrl: '/preview/resale-revenda-oficial.webp', imageAlt: 'Interior de loja de roupas com araras e prateleiras.' },
  { id: 'produtos-exclusivos', eyebrow: 'Produtos exclusivos', title: 'Peças que só a rede tem', description: 'Modelos e cores separados pra quem revende. Sua loja chega na frente.', imageUrl: '/preview/resale-produtos-exclusivos.webp', imageAlt: 'Mesa com camisetas dobradas numa loja de piso de madeira.' },
  { id: 'lojas-parceiras', eyebrow: 'Lojas parceiras', title: 'Do interior às capitais', description: 'Uma rede de lojas de rua que vende o que a rua usa. Bora fazer parte.', imageUrl: '/preview/resale-lojas-parceiras.webp', imageAlt: 'Calçada movimentada em frente a uma loja de rua.' },
];

export async function fetchResalePanels(): Promise<ResalePanelDto[]> {
  return RESALE_PANELS;
}
