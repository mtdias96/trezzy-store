import * as z from 'zod';

// Amostras que o design desenha. A API guarda a cor como texto livre, em minúsculas e sem espaços nas pontas
// ("cinza mescla"): a amostra vem da sugestão de mesmo nome, e cor fora da lista fica com a amostra neutra.
export type ColorSwatch = 'black' | 'white' | 'off-white' | 'heather-gray' | 'green';

export type ColorSuggestion = {
  label: string;
  swatch: ColorSwatch;
};

export const COLOR_SUGGESTIONS: readonly ColorSuggestion[] = [
  { label: 'Preto', swatch: 'black' },
  { label: 'Branco', swatch: 'white' },
  { label: 'Off-white', swatch: 'off-white' },
  { label: 'Cinza mescla', swatch: 'heather-gray' },
  { label: 'Verde', swatch: 'green' },
];

export function colorSuggestionOf(color: string): ColorSuggestion | undefined {
  return COLOR_SUGGESTIONS.find(({ label }) => label.toLowerCase() === color);
}

// O nome que o cliente lê: o da sugestão, ou a cor da API com a primeira letra maiúscula ("preto-verde" → "Preto-verde").
export function colorLabel(color: string): string {
  return colorSuggestionOf(color)?.label ?? `${color.charAt(0).toLocaleUpperCase('pt-BR')}${color.slice(1)}`;
}

// O tom de uma cor do catálogo, como a API guarda. Ele vai para o `style`: só #rrggbb passa.
export const HEX_COLOR = /^#[\da-f]{6}$/;

export const hexColorSchema = z.string().regex(HEX_COLOR);

// Um tom é a cor lisa. Com mais de um, faixas iguais na diagonal: "Preto/Cinza" é o círculo dividido ao meio.
export function swatchBackground(hexes: readonly string[]): string {
  const [only, ...rest] = hexes;

  if (only !== undefined && rest.length === 0) {
    return only;
  }

  const band = 100 / hexes.length;
  const stops = hexes.map((hex, index) => `${hex} ${index * band}% ${(index + 1) * band}%`);

  return `linear-gradient(135deg, ${stops.join(', ')})`;
}
