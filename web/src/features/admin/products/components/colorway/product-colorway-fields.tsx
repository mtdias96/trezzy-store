'use client';

import { useState } from 'react';
import type { Route } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { PlusIcon, XIcon } from 'lucide-react';

import { FormCard } from '@/components/admin/forms/form-card';
import { ColorCircle } from '@/components/common/data-display/color-circle';
import { FormField, FormMessage } from '@/components/common/forms/form-field';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { colorHexes, colorName, colorwayOptions, colorwayTitle, PRODUCT_MAX_COLORS } from '@/features/admin/products/model/colorway';
import type { ProductFormInput } from '@/features/admin/products/model/schema';
import type { CatalogColor, ColorwayCandidate, ProductColorway } from '@/features/admin/products/model/types';
import { useFormContext, useWatch } from '@/lib/form';

import { ColorCreateDialog, type CreateColor } from './color-create-dialog';
import { ColorSelect } from './color-select';

const NO_MODEL = '';

// Só na edição: a ligação salva por conta própria, sem a edição do produto.
export type ColorwayEditing = {
  productId: string;
  colorways: readonly ProductColorway[];
  isSaving: boolean;
  error?: string;
  onSave: () => void;
};

// "Cadastrar outra cor": o título de origem e a cor dele, para o título acompanhar a cor escolhida.
export type ColorwayCopy = {
  title: string;
  colorName: string;
};

type ProductColorwayFieldsProps = {
  candidates: readonly ColorwayCandidate[];
  colors: readonly CatalogColor[];
  onCreateColor: CreateColor;
  copyOf?: ColorwayCopy;
  editing?: ColorwayEditing;
};

export function ProductColorwayFields({ candidates, colors, onCreateColor, copyOf, editing }: ProductColorwayFieldsProps) {
  const { control, getValues, setValue, clearErrors, formState } = useFormContext<ProductFormInput>();
  const [brandId, categoryId, colorIds] = useWatch({ control, name: ['brandId', 'categoryId', 'colorIds'] });
  // A linha que abriu o "+ Nova cor": a cor criada entra nela.
  const [creatingAt, setCreatingAt] = useState<number | null>(null);
  const ready = brandId !== '' && categoryId !== '';
  const options = ready ? colorwayOptions(candidates, colors, { brandId, categoryId, productId: editing?.productId ?? null }) : [];
  const items = [{ value: NO_MODEL, label: 'Nenhum: cor única', disabled: false }, ...options];
  const canAddColor = colorIds.length < PRODUCT_MAX_COLORS && colorIds.every((colorId) => colorId !== '');

  // O título só acompanha a cor enquanto o admin não o editou.
  function changeColors(next: string[], catalog: readonly CatalogColor[] = colors) {
    if (copyOf) {
      const suggested = colorwayTitle(copyOf.title, copyOf.colorName, colorName(colorIds, catalog));

      if (getValues('title') === suggested) {
        setValue('title', colorwayTitle(copyOf.title, copyOf.colorName, colorName(next, catalog)), { shouldDirty: true });
      }
    }

    setValue('colorIds', next, { shouldDirty: true, shouldValidate: formState.isSubmitted });
  }

  function removeColor(index: number) {
    clearErrors('colorIds');
    changeColors(colorIds.filter((_, position) => position !== index));
  }

  function handleCreated(color: CatalogColor) {
    if (creatingAt !== null) {
      changeColors(colorIds.with(creatingAt, color.id), [...colors, color]);
    }

    setCreatingAt(null);
  }

  return (
    <FormCard title="Cor e modelo">
      <ul aria-label="Cores do produto" className="flex flex-col gap-4">
        {colorIds.map((colorId, index) => (
          // A posição é a identidade da linha: a primeira é a cor principal.
          <li key={index} className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <FormField
                control={control}
                name={`colorIds.${index}`}
                label={index === 0 ? 'Cor' : `Cor ${index + 1}`}
                description={index === 0 ? 'Do catálogo. Peça de duas cores: adicione a segunda.' : undefined}
                render={({ field, controlProps }) => (
                  <ColorSelect
                    colors={colors}
                    value={colorId}
                    onChange={(next) => changeColors(colorIds.with(index, next))}
                    onCreateColor={() => setCreatingAt(index)}
                    allowNone={colorIds.length === 1}
                    takenIds={colorIds.filter((_, position) => position !== index)}
                    triggerProps={{ ...controlProps, ref: field.ref, onBlur: field.onBlur }}
                  />
                )}
              />
            </div>
            {index > 0
              ? (
                  <Button type="button" variant="ghost" size="icon" aria-label={`Remover a cor ${index + 1}`} onClick={() => removeColor(index)}>
                    <XIcon aria-hidden />
                  </Button>
                )
              : null}
          </li>
        ))}
      </ul>
      <FormMessage control={control} name="colorIds" />
      {canAddColor
        ? (
            <Button type="button" variant="ghost" className="self-start" onClick={() => changeColors([...colorIds, ''])}>
              <PlusIcon data-icon="inline-start" aria-hidden />
              Adicionar segunda cor
            </Button>
          )
        : null}
      {colorIds.length > 1 && colorIds.every((colorId) => colorId !== '')
        ? (
            <p className="flex items-center gap-2 text-body text-ink-soft">
              Na loja:
              <ColorCircle hexes={colorHexes(colorIds, colors)} size="md" />
              <span className="font-semibold text-ink">{colorName(colorIds, colors)}</span>
            </p>
          )
        : null}
      <FormField
        control={control}
        name="familyOf"
        label="Mesmo modelo de"
        description={ready ? 'Produtos da mesma marca e categoria.' : 'Escolha a marca e a categoria antes.'}
        render={({ field, controlProps }) => (
          <Select items={items} value={field.value} onValueChange={(value) => field.onChange(value ?? NO_MODEL)} disabled={!ready}>
            <SelectTrigger {...controlProps} ref={field.ref} onBlur={field.onBlur}>
              <SelectValue />
            </SelectTrigger>
            {/* O popup renderiza no <body>, fora do container do painel, e voltaria às superfícies da loja. */}
            <SelectContent data-area="admin" alignItemWithTrigger={false}>
              {items.map(({ value, label, disabled }) => (
                <SelectItem key={value} value={value} disabled={disabled}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
      {editing ? <ColorwayEditingActions editing={editing} colors={colors} /> : null}
      <ColorCreateDialog
        open={creatingAt !== null}
        onOpenChange={(open) => setCreatingAt(open ? creatingAt : null)}
        onCreate={onCreateColor}
        onCreated={handleCreated}
      />
    </FormCard>
  );
}

function ColorwayEditingActions({ editing, colors }: { editing: ColorwayEditing; colors: readonly CatalogColor[] }) {
  const { productId, colorways, isSaving, error, onSave } = editing;

  return (
    <div className="flex flex-col gap-3">
      {colorways.length > 0
        ? (
            <ul aria-label="Outras cores deste modelo" className="flex flex-col gap-2">
              {colorways.map(({ id, title, colorIds, coverUrl }) => (
                <li key={id}>
                  <Link href={`/admin/produtos/${id}` as Route} className="flex items-center gap-3 rounded-card text-body text-foreground hover:bg-muted">
                    <span className="relative size-10 shrink-0 overflow-hidden rounded-card bg-muted">
                      {coverUrl ? <Image src={coverUrl} alt="" fill sizes="40px" className="object-cover" /> : null}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 truncate font-semibold">
                        <ColorCircle hexes={colorHexes(colorIds, colors)} />
                        {colorName(colorIds, colors) || 'Sem cor'}
                      </span>
                      <span className="block truncate text-caption text-muted-foreground">{title}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )
        : null}
      {error ? <p role="alert" className="text-body-sm text-danger-700">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={onSave} disabled={isSaving}>
          {isSaving ? 'Salvando…' : 'Salvar cores'}
        </Button>
        <Button variant="outline" nativeButton={false} render={<Link href={`/admin/produtos/novo?modelo=${productId}` as Route} />}>
          Cadastrar outra cor
        </Button>
      </div>
    </div>
  );
}
