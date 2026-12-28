import { prisma } from "../../../../shared/infra/database/prisma.js";
import { Badge } from "../../../../domain/entities/badge.js";
import { BadgesRepository } from "../../../../domain/repositories/badges-repository.js";

export class PrismaBadgesRepository implements BadgesRepository {
  async create(badge: Badge): Promise<Badge> {
    await prisma.badge.create({
      data: {
        id: badge.id,
        name: badge.name,
        description: badge.description,
        iconUrl: badge.iconUrl,
      },
    });

    return badge;
  }

  async findMany(): Promise<Badge[]> {
    const badges = await prisma.badge.findMany();

    return badges.map((badge) => new Badge(badge));
  }
}
