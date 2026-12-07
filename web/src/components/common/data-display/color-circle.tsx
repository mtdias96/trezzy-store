import { cn } from 'cn';

import { swatchBackground } from '@/lib/color';

const sizeClass = {
  sm: 'size-2.5',
  md: 'size-4',
  lg: 'size-7',
} satisfies Record<'sm' | 'md' | 'lg', string>;

type ColorCircleProps = {
  // Os tons do catálogo, a cor principal primeiro. Vazio: produto sem cor, com a amostra neutra.
  hexes: readonly string[];
  size?: keyof typeof sizeClass;
};

// A borda separa o branco do fundo branco.
export function ColorCircle({ hexes, size = 'sm' }: ColorCircleProps) {
  return (
    <span
      aria-hidden
      className={cn('shrink-0 rounded-pill border border-gray-300', sizeClass[size], hexes.length === 0 ? 'bg-gray-100' : '')}
      style={hexes.length > 0 ? { background: swatchBackground(hexes) } : undefined}
    />
  );
}
