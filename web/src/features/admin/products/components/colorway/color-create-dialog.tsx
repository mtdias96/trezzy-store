'use client';

import { type KeyboardEvent, useState, useTransition } from 'react';

import { ColorCircle } from '@/components/common/data-display/color-circle';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ColorCreateInput } from '@/features/admin/products/model/schema';
import type { CatalogColor } from '@/features/admin/products/model/types';
import type { ActionResult } from '@/lib/action-result';

export type CreateColor = (input: ColorCreateInput) => Promise<ActionResult<CatalogColor>>;

type ColorCreateDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: CreateColor;
  onCreated: (color: CatalogColor) => void;
};

export function ColorCreateDialog({ open, onOpenChange, onCreate, onCreated }: ColorCreateDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* O portal renderiza fora do container do painel: o data-area devolve as superfícies do admin. */}
      <DialogContent data-area="admin" className="gap-5 rounded-2xl p-5 shadow-modal sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nova cor</DialogTitle>
          <DialogDescription>
            Entra no catálogo e já fica escolhida aqui. Cadastre cores base: “Preto/Cinza” é a combinação de duas.
          </DialogDescription>
        </DialogHeader>
        <ColorCreateBody onCreate={onCreate} onCreated={onCreated} />
      </DialogContent>
    </Dialog>
  );
}

// Sem <form>: o diálogo fica dentro do formulário do produto na árvore do React, e o submit subiria até ele.
function ColorCreateBody({ onCreate, onCreated }: Pick<ColorCreateDialogProps, 'onCreate' | 'onCreated'>) {
  const [name, setName] = useState('');
  // null até o admin escolher: o seletor do navegador abriria no preto, e o tom sairia sem querer.
  const [hex, setHex] = useState<string | null>(null);
  const [result, setResult] = useState<ActionResult<CatalogColor> | null>(null);
  const [isCreating, startCreating] = useTransition();
  const failure = result && !result.ok ? result : null;
  const nameError = failure?.fieldErrors?.name?.[0];
  const hexError = failure?.fieldErrors?.hex?.[0];
  const formError = failure && !nameError && !hexError ? failure.error : undefined;

  function create() {
    startCreating(async () => {
      const created = await onCreate({ name, hex: hex ?? '' });

      setResult(created);

      if (created.ok) {
        onCreated(created.data);
      }
    });
  }

  function handleNameKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      create();
    }
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <Label htmlFor="color-create-name">Nome</Label>
        <Input
          id="color-create-name"
          autoFocus
          maxLength={40}
          placeholder="Ex.: Vinho"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={handleNameKey}
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? 'color-create-name-error' : undefined}
        />
        {nameError ? <p id="color-create-name-error" className="text-body-sm text-danger-700">{nameError}</p> : null}
      </div>
      <div className="flex flex-col gap-2">
        <span aria-hidden className="text-body-sm font-semibold">Tom</span>
        <label
          className="
            flex h-ctl-lg cursor-pointer items-center gap-3 rounded-xl border border-gray-250 bg-card px-4
            transition-colors
            focus-within:border-ring focus-within:shadow-focus-brand
            hover:border-ink
          "
        >
          <ColorCircle hexes={hex ? [hex] : []} size="lg" />
          <span className="font-mono text-body text-ink">{hex ?? 'Escolher o tom'}</span>
          <span className="sr-only">Tom da cor</span>
          <input
            type="color"
            className="sr-only"
            onChange={(event) => setHex(event.target.value)}
            aria-invalid={hexError ? true : undefined}
            aria-describedby={hexError ? 'color-create-hex-error' : undefined}
          />
        </label>
        {hexError ? <p id="color-create-hex-error" className="text-body-sm text-danger-700">{hexError}</p> : null}
      </div>
      {formError ? <p role="alert" className="text-body-sm text-danger-700">{formError}</p> : null}
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
        <Button type="button" onClick={create} disabled={isCreating}>
          {isCreating ? 'Criando…' : 'Criar cor'}
        </Button>
      </DialogFooter>
    </>
  );
}
