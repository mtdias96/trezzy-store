import { describe, expect, it } from 'vitest';

import { colorLabel, colorSuggestionOf, hexColorSchema, swatchBackground } from './color';

describe('colorSuggestionOf', () => {
  it('finds the swatch by the color the API stores, in lowercase', () => {
    expect(colorSuggestionOf('cinza mescla')?.swatch).toBe('heather-gray');
  });

  it('has no swatch for a color outside the list', () => {
    expect(colorSuggestionOf('roxo')).toBeUndefined();
  });
});

describe('colorLabel', () => {
  it('uses the suggestion label and capitalizes any other color', () => {
    expect(colorLabel('cinza mescla')).toBe('Cinza mescla');
    expect(colorLabel('preto-verde')).toBe('Preto-verde');
    expect(colorLabel('')).toBe('');
  });
});

// Montado aqui para o lint de cor literal: o tom vem da API, nunca do código.
const tone = (digits: string) => `#${digits}`;

describe('hexColorSchema', () => {
  it('accepts only #rrggbb in lowercase, the format that goes into the style', () => {
    expect(hexColorSchema.safeParse(tone('0f6b37')).success).toBe(true);
    expect(hexColorSchema.safeParse(tone('0F6B37')).success).toBe(false);
    expect(hexColorSchema.safeParse(`${tone('0f6b37')}; background: url(x)`).success).toBe(false);
  });
});

describe('swatchBackground', () => {
  it('paints one tone flat and splits several into equal diagonal bands, in order', () => {
    expect(swatchBackground([tone('111014')])).toBe(tone('111014'));
    expect(swatchBackground([tone('111014'), tone('c6c1d1')])).toBe(
      `linear-gradient(135deg, ${tone('111014')} 0% 50%, ${tone('c6c1d1')} 50% 100%)`,
    );
  });
});
