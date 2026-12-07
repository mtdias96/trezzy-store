import { Injectable } from '@kernel/decorators/Injectable';
import { ValidationError } from '@application/errors/ValidationError';
import { ColorRepository } from '@infra/database/repositories/ColorRepository';

@Injectable()
export class CreateColorUseCase {
  constructor(private readonly colorRepository: ColorRepository) {}

  async execute({ name, hex }: CreateColorUseCase.Input): Promise<CreateColorUseCase.Output> {
    if (await this.colorRepository.existsWithName(name)) {
      throw new ValidationError([{ field: 'name', error: 'A color with this name already exists.' }]);
    }

    return { id: await this.colorRepository.create({ name, hex }) };
  }
}

export namespace CreateColorUseCase {
  export type Input = {
    name: string;
    hex: string;
  };

  export type Output = { id: string };
}
