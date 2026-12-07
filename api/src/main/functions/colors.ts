import 'reflect-metadata';

import { CreateColorController } from '@application/controllers/colors/CreateColorController';
import { ListColorsController } from '@application/controllers/colors/ListColorsController';
import { lambdaHttpAdapter } from '@main/adapters/lambdaHttpAdapter';

export const handler = lambdaHttpAdapter([
  { method: 'GET', path: '/admin/colors', handler: ListColorsController, permission: 'products:read' },
  { method: 'POST', path: '/admin/colors', handler: CreateColorController, permission: 'products:write' },
]);
