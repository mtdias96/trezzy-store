import * as z from 'zod';

// Id de uma linha do banco. Em minúsculas porque o use case procura cada id no que o Postgres devolve, que vem sempre
// em minúsculas: um uuid em maiúsculas passaria na validação e nunca acharia a linha.
export const idSchema = z.uuid().transform((id) => id.toLowerCase());
