import { z } from "zod";

// ?a=1&a=2 chega como array, e não como texto.
export type SearchParam = string | string[] | undefined;

const pageSchema = z.coerce.number().int().min(1).max(10_000).catch(1);

export function getFirst(param: SearchParam): string | undefined {
  return Array.isArray(param) ? param[0] : param;
}

export function parsePage(param: SearchParam): number {
  return pageSchema.parse(getFirst(param));
}
