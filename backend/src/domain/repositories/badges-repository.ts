import { Badge } from "../entities/badge.js";

export interface BadgesRepository {
  create(badge: Badge): Promise<Badge>;
  findMany(): Promise<Badge[]>;
}
