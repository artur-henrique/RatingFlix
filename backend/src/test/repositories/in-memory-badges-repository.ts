import { Badge } from "../../domain/entities/badge.js";
import { BadgesRepository } from "../../domain/repositories/badges-repository.js";

export class InMemoryBadgesRepository implements BadgesRepository {
  public items: Badge[] = [];

  async create(badge: Badge): Promise<Badge> {
    this.items.push(badge);
    return badge;
  }

  async findMany(): Promise<Badge[]> {
    return this.items;
  }
}
