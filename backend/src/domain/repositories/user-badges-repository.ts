import { Badge } from "../entities/badge.js";

export interface UserBadgesRepository {
  create(userId: string, badgeId: string): Promise<void>;
  delete(userId: string, badgeId: string): Promise<void>;
  findUserIdsByBadgeNames(names: string[]): Promise<string[]>;
  findManyByUserId(userId: string): Promise<Badge[]>;
}
