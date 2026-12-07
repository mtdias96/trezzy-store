import { Injectable } from '@kernel/decorators/Injectable';
import { Schema } from '@kernel/decorators/Schema';
import { Controller } from '@application/contracts/Controller';
import { CreateColorUseCase } from '@application/useCases/colors/CreateColorUseCase';

import { type CreateColorBody, createColorSchema } from './schemas/createColorSchema';

@Injectable()
@Schema(createColorSchema)
export class CreateColorController extends Controller<'private', CreateColorController.Response> {
  protected override readonly routeType = 'private';

  constructor(private readonly createColorUseCase: CreateColorUseCase) {
    super();
  }

  protected override async handle({
    body,
  }: Controller.Request<'private', CreateColorBody>): Promise<Controller.Response<CreateColorController.Response>> {
    const { name, hex } = body;
    const { id } = await this.createColorUseCase.execute({ name, hex });

    return { statusCode: 201, body: { id } };
  }
}

export namespace CreateColorController {
  export type Response = {
    id: string;
  };
}
