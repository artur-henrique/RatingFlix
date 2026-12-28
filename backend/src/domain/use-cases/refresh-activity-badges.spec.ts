import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { Badge } from "../entities/badge.js";
import { InMemoryBadgesRepository } from "../../test/repositories/in-memory-badges-repository.js";
import { InMemoryReviewsRepository } from "../../test/repositories/in-memory-reviews-repository.js";
import { InMemoryUserBadgesRepository } from "../../test/repositories/in-memory-user-badges-repository.js";
import { InMemoryVotesRepository } from "../../test/repositories/in-memory-votes-repository.js";
import { SilentLogger } from "../../test/services/silent-logger.js";
import { RecalculateUserGamificationUseCase } from "./recalculate-user-gamification.js";
import { RefreshActivityBadgesUseCase } from "./refresh-activity-badges.js";

describe("Refresh Activity Badges Use Case", () => {
  it("should remove activity badges from users who stopped publishing", async () => {
    const badgesRepository = new InMemoryBadgesRepository();
    const userBadgesRepository = new InMemoryUserBadgesRepository(badgesRepository);
    const reviewsRepository = new InMemoryReviewsRepository();
    const recalculate = new RecalculateUserGamificationUseCase(
      reviewsRepository,
      new InMemoryVotesRepository(reviewsRepository),
      badgesRepository,
      userBadgesRepository,
      new SilentLogger()
    );
    const sut = new RefreshActivityBadgesUseCase(userBadgesRepository, recalculate);

    const inactiveUserId = randomUUID();
    const morpheus = await badgesRepository.create(new Badge({ name: "Morpheus", description: "", iconUrl: "" }));
    await userBadgesRepository.create(inactiveUserId, morpheus.id);

    await sut.execute();

    expect(await userBadgesRepository.findManyByUserId(inactiveUserId)).toHaveLength(0);
  });
});
