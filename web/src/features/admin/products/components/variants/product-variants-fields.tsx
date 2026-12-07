'use client';

import { useState } from 'react';
import { ZapIcon } from 'lucide-react';

import { FormCard } from '@/components/admin/forms/form-card';
import { FormMessage } from '@/components/common/forms/form-field';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { ProductFormInput } from '@/features/admin/products/model/schema';
import type { CategoryOption } from '@/features/admin/products/model/types';
import { generateVariants, SIZE_GRIDS, type SizeGridId, SIZES_BY_GRID } from '@/features/admin/products/model/variants';
import { useFieldArray, useFormContext, useWatch } from '@/lib/form';

import { VariantsTable } from './variants-table';

type ProductVariantsFieldsProps = {
  categories: readonly CategoryOption[];
  defaultSizeGrid: SizeGridId;
};

function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

export function ProductVariantsFields({ categories, defaultSizeGrid }: ProductVariantsFieldsProps) {
  const { control } = useFormContext<ProductFormInput>();
  const { fields, append, remove } = useFieldArray({ control, name: 'variants' });
  const [categoryId, basePriceInCents, variants] = useWatch({ control, name: ['categoryId', 'basePriceInCents', 'variants'] });

  const [grid, setGrid] = useState(defaultSizeGrid);
  const [sizes, setSizes] = useState<readonly string[]>(SIZES_BY_GRID[defaultSizeGrid]);
  const [suggestedFor, setSuggestedFor] = useState(categoryId);

  function chooseGrid(next: SizeGridId) {
    setGrid(next);
    setSizes(SIZES_BY_GRID[next]);
  }

  // A grade é da categoria: trocar a categoria sugere a grade dela, e o admin ainda pode escolher outra.
  if (categoryId !== suggestedFor) {
    setSuggestedFor(categoryId);
    const categoryGrid = categories.find(({ value }) => value === categoryId)?.grid;

    if (categoryGrid && categoryGrid !== grid) {
      chooseGrid(categoryGrid);
    }
  }

  function toggleSize(size: string) {
    setSizes((current) => (current.includes(size) ? current.filter((item) => item !== size) : [...current, size]));
  }

  const orderedSizes = SIZES_BY_GRID[grid].filter((size) => sizes.includes(size));
  const generated = generateVariants(orderedSizes, basePriceInCents, variants);
  const activeCount = variants.filter(({ active }) => active).length;

  return (
    <FormCard
      title="Variantes"
      count={fields.length}
      meta={fields.length > 0 ? `${activeCount} ativas` : 'Gere a grade abaixo'}
    >
      <div className="flex flex-col gap-2.5">
        <p id="size-grid-label" className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-body-sm font-semibold">Tipo de grade</span>
          <span className="text-caption text-muted-foreground">Escolha uma categoria para receber uma sugestão</span>
        </p>
        <RadioGroup
          aria-labelledby="size-grid-label"
          value={grid}
          onValueChange={(value) => chooseGrid(value as SizeGridId)}
          className="grid-cols-1 gap-2.5 sm:grid-cols-3"
        >
          {SIZE_GRIDS.map(({ id, label, examples, range }) => (
            <label
              key={id}
              className="
                flex cursor-pointer flex-col gap-1 rounded-2xl border border-gray-250 bg-card px-3.5 py-3
                transition-colors
                has-data-checked:border-ink has-data-checked:ring-1 has-data-checked:ring-ink
              "
            >
              <span className="flex items-center gap-2.5">
                <RadioGroupItem value={id} />
                <span className="text-body-lg font-semibold">{label}</span>
              </span>
              <span className="text-body-sm text-muted-foreground">{examples}</span>
              <span className="font-mono text-caption text-ink-soft">{range}</span>
            </label>
          ))}
        </RadioGroup>
      </div>
      <div className="flex flex-col gap-2.5">
        <p id="variant-sizes-label" className="text-body-sm font-semibold">Tamanhos</p>
        <ul aria-labelledby="variant-sizes-label" className="flex flex-wrap gap-1.5">
          {SIZES_BY_GRID[grid].map((size) => {
            const isSelected = sizes.includes(size);

            return (
              <li key={size}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleSize(size)}
                  className={
                    isSelected
                      ? 'h-ctl-sm min-w-10 rounded-pill border border-ink bg-ink px-3 font-mono text-body-sm text-gray-0'
                      : `
                        h-ctl-sm min-w-10 rounded-pill border border-gray-250 bg-card px-3 font-mono text-body-sm
                        text-muted-foreground transition-colors
                        hover:border-ink hover:text-ink
                      `
                  }
                >
                  {size}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="flex flex-col gap-3 rounded-2xl bg-gray-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-body text-ink-soft">
          {`${plural(orderedSizes.length, 'tamanho', 'tamanhos')} · ${plural(generated.length, 'variante nova', 'variantes novas')}`}
        </p>
        <Button
          type="button"
          variant="inverse"
          shape="pill"
          className="font-semibold"
          disabled={generated.length === 0}
          onClick={() => append(generated)}
        >
          <ZapIcon data-icon="inline-start" aria-hidden />
          Gerar variantes
        </Button>
      </div>
      <FormMessage control={control} name="variants" />
      {fields.length > 0
        ? <VariantsTable fields={fields} onRemove={remove} />
        : (
            <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-dashed border-gray-300 px-6 py-7 text-center">
              <p className="text-body-lg font-semibold">Nenhuma variante ainda</p>
              <p className="max-w-sm text-body text-muted-foreground">
                Escolha a grade e os tamanhos acima e toque em Gerar variantes. Dá para ajustar SKU, preço e estoque
                de cada uma depois.
              </p>
            </div>
          )}
    </FormCard>
  );
}
