import { inArray, sql } from 'drizzle-orm';

import { Injectable } from '@kernel/decorators/Injectable';
import { ApplicationError } from '@application/errors/ApplicationError';
import { ErrorCode } from '@application/errors/ErrorCode';
import { DrizzleClient } from '@infra/database/drizzle/DrizzleClient';
import { isUniqueViolation } from '@infra/database/drizzle/isUniqueViolation';
import { colors } from '@infra/database/drizzle/schema/catalog';

@Injectable()
export class ColorRepository {
  constructor(private readonly drizzle: DrizzleClient) {}

  async findAll(): Promise<ColorRepository.Color[]> {
    return this.drizzle.db.select({ id: colors.id, name: colors.name, hex: colors.hex, active: colors.active }).from(colors);
  }

  // Indexado pelo id: quem chama procura cada cor do produto, nunca percorre a lista.
  async findByIds(ids: readonly string[]): Promise<Map<string, ColorRepository.Color>> {
    if (ids.length === 0) {
      return new Map();
    }

    const rows = await this.drizzle.db
      .select({ id: colors.id, name: colors.name, hex: colors.hex, active: colors.active })
      .from(colors)
      .where(inArray(colors.id, [...ids]));

    return new Map(rows.map((color) => [color.id, color]));
  }

  // "Preto" e "preto" são a mesma cor.
  async existsWithName(name: string): Promise<boolean> {
    const [row] = await this.drizzle.db.select({ id: colors.id }).from(colors).where(sql`lower(${colors.name}) = lower(${name})`).limit(1);

    return row !== undefined;
  }

  async create({ name, hex }: ColorRepository.CreateInput): Promise<string> {
    try {
      const [row] = await this.drizzle.db.insert(colors).values({ name, hex }).returning({ id: colors.id });

      if (!row) {
        throw new Error('Insert into colors returned no rows.');
      }

      return row.id;
    } catch (error) {
      // Dois cadastros da mesma cor ao mesmo tempo: o use case já conferiu o nome, e o unique barra o segundo.
      if (isUniqueViolation(error, 'colors_name_unique')) {
        throw new ApplicationError(ErrorCode.CONFLICT, 'A color with this name was just created.');
      }

      throw error;
    }
  }
}

export namespace ColorRepository {
  export type Color = { id: string; name: string; hex: string; active: boolean };
  export type CreateInput = { name: string; hex: string };
}
