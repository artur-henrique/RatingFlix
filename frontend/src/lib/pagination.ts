import type { Paginated } from "./types";

export function getTotalPages({ total, perPage }: Pick<Paginated<unknown>, "total" | "perPage">): number {
  return Math.max(1, Math.ceil(total / perPage));
}
