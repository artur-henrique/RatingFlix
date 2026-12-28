import { prisma } from "../../../../shared/infra/database/prisma.js";
import { Badge } from "../../../../domain/entities/badge.js";
import { UserBadgesRepository } from "../../../../domain/repositories/user-badges-repository.js";

export class PrismaUserBadgesRepository implements UserBadgesRepository {
  // As duas operações são idempotentes: votos simultâneos em críticas do mesmo
  // autor podem conceder (ou retirar) o mesmo badge ao mesmo tempo.
  async create(userId: string, badgeId: string): Promise<void> {
    await prisma.userBadge.createMany({ data: [{ userId, badgeId }], skipDuplicates: true });
  }

  async delete(userId: string, badgeId: string): Promise<void> {
    await prisma.userBadge.deleteMany({ where: { userId, badgeId } });
  }

  async findUserIdsByBadgeNames(names: string[]): Promise<string[]> {
    const holders = await prisma.userBadge.findMany({
      where: { badge: { name: { in: names } } },
      distinct: ["userId"],
      select: { userId: true },
    });

    return holders.map(({ userId }) => userId);
  }

  async findManyByUserId(userId: string): Promise<Badge[]> {
    const userBadges = await prisma.userBadge.findMany({
      where: {
        userId,
      },
      include: {
        badge: true,
      },
    });

    return userBadges.map(({ badge }) => new Badge(badge));
  }
}
