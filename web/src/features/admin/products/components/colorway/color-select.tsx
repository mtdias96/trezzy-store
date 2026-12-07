'use client';

import type { Ref } from 'react';
import { PlusIcon } from 'lucide-react';

import { ColorCircle } from '@/components/common/data-display/color-circle';
import type { FormControlProps } from '@/components/common/forms/form-field';
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { CatalogColor } from '@/features/admin/products/model/types';

const NO_COLOR = '';
// O "+ Nova cor" é um item da lista: escolher abre o diálogo e não muda o valor.
const NEW_COLOR = 'nova-cor';

type ColorSelectProps = {
  colors: readonly CatalogColor[];
  value: string;
  onChange: (colorId: string) => void;
  onCreateColor: () => void;
  // Só a primeira linha, quando sozinha: o produto sem cor.
  allowNone: boolean;
  // As cores das outras linhas, que não podem se repetir nesta.
  takenIds: readonly string[];
  triggerProps: FormControlProps & { ref: Ref<HTMLButtonElement>; onBlur: () => void };
};

function ColorLabel({ color }: { color: CatalogColor }) {
  return (
    <span className="flex items-center gap-2">
      <ColorCircle hexes={[color.hex]} size="md" />
      {color.name}
      {color.active ? null : <span className="text-muted-foreground">(desativada)</span>}
    </span>
  );
}

export function ColorSelect({ colors, value, onChange, onCreateColor, allowNone, takenIds, triggerProps }: ColorSelectProps) {
  // A cor desativada some da lista, menos quando já é a deste produto.
  const options = colors.filter(({ id, active }) => active || id === value);

  function handleChange(next: string | null) {
    if (next === NEW_COLOR) {
      onCreateColor();

      return;
    }

    onChange(next ?? NO_COLOR);
  }

  return (
    <Select value={value} onValueChange={handleChange}>
      <SelectTrigger {...triggerProps}>
        <SelectValue>
          {(selected: string) => {
            const color = colors.find(({ id }) => id === selected);

            if (color) {
              return <ColorLabel color={color} />;
            }

            return <span className="text-muted-foreground">{allowNone ? 'Sem cor' : 'Escolha a cor'}</span>;
          }}
        </SelectValue>
      </SelectTrigger>
      {/* O popup renderiza no <body>, fora do container do painel, e voltaria às superfícies da loja. */}
      <SelectContent data-area="admin" alignItemWithTrigger={false}>
        {allowNone ? <SelectItem value={NO_COLOR}>Sem cor</SelectItem> : null}
        {options.map((color) => (
          <SelectItem key={color.id} value={color.id} disabled={takenIds.includes(color.id)}>
            <ColorLabel color={color} />
          </SelectItem>
        ))}
        <SelectSeparator />
        <SelectItem value={NEW_COLOR}>
          <span className="flex items-center gap-2 font-semibold">
            <PlusIcon aria-hidden />
            Nova cor
          </span>
        </SelectItem>
      </SelectContent>
    </Select>
  );
}
