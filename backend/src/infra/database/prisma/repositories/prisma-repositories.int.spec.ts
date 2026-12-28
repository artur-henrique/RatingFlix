import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { Badge } from "../../../../domain/entities/badge.js";
import { Review } from "../../../../domain/entities/review.js";
import { User } from "../../../../domain/entities/user.js";
import { Vote } from "../../../../domain/entities/vote.js";
import { ReviewAlreadyExistsError } from "../../../../domain/errors/review-already-exists-error.js";
import { ReviewNotFoundError } from "../../../../domain/errors/review-not-found-error.js";
import { UserAlreadyExistsError } from "../../../../domain/errors/user-already-exists-error.js";
import { prisma } from "../../../../shared/infra/database/prisma.js";
import { PrismaBadgesRepository } from "./prisma-badges-repository.js";
import { PrismaFollowsRepository } from "./prisma-follows-repository.js";
import { PrismaReviewsRepository } from "./prisma-reviews-repository.js";
import { PrismaUserBadgesRepository } from "./prisma-user-badges-repository.js";
import { PrismaUsersRepository } from "./prisma-users-repository.js";
import { PrismaVotesRepository } from "./prisma-votes-repository.js";
import { NOW } from "../../../../test/services/fixed-clock.js";

const users = new PrismaUsersRepository();
const reviews = new PrismaReviewsRepository();
const votes = new PrismaVotesRepository();
const follows = new PrismaFollowsRepository();
const badges = new PrismaBadgesRepository();
const userBadges = new PrismaUserBadgesRepository();

const createUser = (username: string) =>
  users.create(new User({ username, email: `${username}@example.com`, passwordHash: "hash", createdAt: NOW }));

const newReview = (userId: string, createdAt = NOW) =>
  new Review({ userId, tmdbId: "550", mediaType: "movie", rating: 5, createdAt });

describe("Prisma repositories", () => {
  beforeEach(async () => {
    await prisma.user.deleteMany();
    await prisma.badge.deleteMany();
  });

  afterAll(() => prisma.$disconnect());

  // Tabela nova sem RLS fica aberta a quem tiver a chave pública do Supabase.
  it("should have row level security enabled on every table", async () => {
    const unprotected = await prisma.$queryRaw`
      SELECT relname::text AS "table" FROM pg_class
      WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r', 'p') AND NOT relrowsecurity`;

    expect(unprotected).toEqual([]);
  });

  it("should find accounts regardless of case, without treating _ as a wildcard", async () => {
    await createUser("Ana_B");

    expect((await users.findByUsername("ana_b"))?.username).toBe("Ana_B");
    expect(await users.findByEmail("ANA_B@EXAMPLE.COM")).not.toBeNull();
    expect(await users.findByUsername("anaxb")).toBeNull();
  });

  it("should turn a duplicated account into a domain error", async () => {
    await createUser("artur");

    await expect(createUser("ARTUR")).rejects.toBeInstanceOf(UserAlreadyExistsError);
  });

  it("should accept only one of two simultaneous reviews of the same title", async () => {
    const { id } = await createUser("artur");

    const results = await Promise.allSettled([reviews.create(newReview(id)), reviews.create(newReview(id))]);
    const rejected = results.filter((result) => result.status === "rejected");

    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(ReviewAlreadyExistsError);
  });

  it("should report an edit of a review deleted meanwhile", async () => {
    const { id } = await createUser("artur");

    await expect(reviews.save(newReview(id))).rejects.toBeInstanceOf(ReviewNotFoundError);
  });

  it("should count all reviews or only the recent ones", async () => {
    const { id } = await createUser("artur");
    await reviews.create(newReview(id, new Date("2020-01-01")));

    expect(await reviews.countByUserId(id)).toBe(1);
    expect(await reviews.countByUserId(id, new Date("2021-01-01"))).toBe(0);
  });

  it("should keep one vote per user, switch it and summarize", async () => {
    const author = await createUser("author");
    const voter = await createUser("voter");
    const other = await createUser("other");
    const review = await reviews.create(newReview(author.id));
    const vote = (userId: string, type: Vote["type"]) => votes.save(new Vote({ userId, reviewId: review.id, type, createdAt: NOW }));

    await Promise.all([vote(voter.id, "upvote"), vote(voter.id, "upvote")]);
    await vote(voter.id, "downvote");
    await vote(other.id, "upvote");

    const summary = await votes.countAndUserVoteByReviewIds([review.id], voter.id);
    expect(summary.get(review.id)).toStrictEqual({ upvotes: 1, downvotes: 1, myVote: "downvote" });
    expect(await votes.countVotesByReviewOwner(author.id)).toBe(1);
  });

  it("should tolerate repeated follows and badge grants", async () => {
    const a = await createUser("aaa");
    const b = await createUser("bbb");
    const badge = await badges.create(new Badge({ name: "Morpheus", description: "", iconUrl: "" }));

    await Promise.all([follows.follow(a.id, b.id), follows.follow(a.id, b.id)]);
    await Promise.all([userBadges.create(a.id, badge.id), userBadges.create(a.id, badge.id)]);

    expect(await follows.findFollowingIds(a.id)).toStrictEqual([b.id]);
    expect(await userBadges.findUserIdsByBadgeNames(["Morpheus"])).toStrictEqual([a.id]);

    await Promise.all([follows.unfollow(a.id, b.id), follows.unfollow(a.id, b.id)]);
    await Promise.all([userBadges.delete(a.id, badge.id), userBadges.delete(a.id, badge.id)]);
    expect(await follows.isFollowing(a.id, b.id)).toBe(false);
  });

  it("should let the database refuse an invalid rating", async () => {
    const { id } = await createUser("artur");

    await expect(
      prisma.review.create({ data: { userId: id, tmdbId: "550", mediaType: "movie", rating: 9 } })
    ).rejects.toThrow("reviews_rating_check");
  });

  it("should report a vote on a review deleted meanwhile", async () => {
    const { id } = await createUser("artur");

    await expect(votes.save(new Vote({ userId: id, reviewId: newReview(id).id, type: "upvote", createdAt: NOW }))).rejects.toBeInstanceOf(
      ReviewNotFoundError
    );
  });

  it("should list each author once, a batch at a time", async () => {
    const ids = [(await createUser("aaa")).id, (await createUser("bbb")).id, (await createUser("ccc")).id].sort();
    for (const id of ids) {
      await reviews.create(newReview(id));
      await reviews.create(new Review({ userId: id, tmdbId: "603", mediaType: "movie", rating: 4, createdAt: NOW }));
    }

    const first = await reviews.findAuthorIds(2);
    const second = await reviews.findAuthorIds(2, first.at(-1));

    expect(first).toStrictEqual(ids.slice(0, 2));
    expect(second).toStrictEqual(ids.slice(2));
  });

  it("should replace only the password hash of that user", async () => {
    const user = await createUser("artur");
    const other = await createUser("maria");

    await users.updatePasswordHash(user.id, "new-hash");

    expect((await users.findById(user.id))?.passwordHash).toBe("new-hash");
    expect((await users.findById(other.id))?.passwordHash).toBe("hash");
  });
});
