import { Injectable } from '@kernel/decorators/Injectable';
import { ColorRepository } from '@infra/database/repositories/ColorRepository';

// O ORDER BY do banco compara bytes: "Âmbar" iria para depois do "z".
const byName = new Intl.Collator('pt-BR', { sensitivity: 'base' });

@Injectable()
export class ListColorsUseCase {
  constructor(private readonly colorRepository: ColorRepository) {}

  async execute(): Promise<ListColorsUseCase.Output> {
    const colors = await this.colorRepository.findAll();

    return { colors: colors.sort((a, b) => byName.compare(a.name, b.name)) };
  }
}

export namespace ListColorsUseCase {
  export type Output = {
    colors: { id: string; name: string; hex: string; active: boolean }[];
  };
}
