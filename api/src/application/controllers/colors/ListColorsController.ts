import { Injectable } from '@kernel/decorators/Injectable';
import { Controller } from '@application/contracts/Controller';
import { ListColorsUseCase } from '@application/useCases/colors/ListColorsUseCase';

@Injectable()
export class ListColorsController extends Controller<'private', ListColorsController.Response> {
  protected override readonly routeType = 'private';

  constructor(private readonly listColorsUseCase: ListColorsUseCase) {
    super();
  }

  protected override async handle(): Promise<Controller.Response<ListColorsController.Response>> {
    const { colors } = await this.listColorsUseCase.execute();

    return { statusCode: 200, body: { colors } };
  }
}

export namespace ListColorsController {
  export type Color = {
    id: string;
    name: string;
    // #rrggbb em minúsculas.
    hex: string;
    active: boolean;
  };

  export type Response = {
    colors: Color[];
  };
}
