import { describe, it, expect, beforeEach } from "vitest";
import { randomUUID } from "node:crypto";
import { UpdateReviewUseCase } from "./update-review.js";
import { InMemoryReviewsRepository } from "../../test/repositories/in-memory-reviews-repository.js";
import { Review } from "../entities/review.js";
import { ReviewNotFoundError } from "../errors/review-not-found-error.js";
import { NotReviewOwnerError } from "../errors/not-review-owner-error.js";
import { NOW } from "../../test/services/fixed-clock.js";

const EDITED_AT = new Date("2026-02-01T12:00:00.000Z");
let reviewsRepository: InMemoryReviewsRepository;
let sut: UpdateReviewUseCase;

describe("Update Review Use Case", () => {
  beforeEach(() => {
    reviewsRepository = new InMemoryReviewsRepository();
    sut = new UpdateReviewUseCase(reviewsRepository, () => EDITED_AT);
  });

  it("should let the author edit rating and content", async () => {
    const authorId = randomUUID();
    const review = await reviewsRepository.create(
      new Review({ userId: authorId, tmdbId: "550", mediaType: "movie", rating: 3, content: "Meh.", createdAt: NOW })
    );

    const { review: updated } = await sut.execute({
      reviewId: review.id,
      userId: authorId,
      rating: 5,
      content: "Actually, this is a masterpiece.",
    });

    expect(updated.rating).toBe(5);
    expect(updated.content).toBe("Actually, this is a masterpiece.");
    expect(updated.createdAt).toEqual(NOW);
    expect(updated.updatedAt).toEqual(EDITED_AT);
  });

  it("should not let another user edit someone else's review", async () => {
    const authorId = randomUUID();
    const otherUserId = randomUUID();
    const review = await reviewsRepository.create(
      new Review({ userId: authorId, tmdbId: "550", mediaType: "movie", rating: 3, createdAt: NOW })
    );

    await expect(
      sut.execute({ reviewId: review.id, userId: otherUserId, rating: 1, content: "Hijacked!" })
    ).rejects.toBeInstanceOf(NotReviewOwnerError);
  });

  it("should reject a fractional rating", async () => {
    const userId = randomUUID();
    const review = await reviewsRepository.create(
      new Review({ userId, tmdbId: "550", mediaType: "movie", rating: 3, createdAt: NOW })
    );

    await expect(sut.execute({ reviewId: review.id, userId, rating: 4.5 })).rejects.toThrow();
    expect(review.rating).toBe(3);
  });

  it("should throw when the review does not exist", async () => {
    await expect(
      sut.execute({ reviewId: randomUUID(), userId: randomUUID(), rating: 5, content: null })
    ).rejects.toBeInstanceOf(ReviewNotFoundError);
  });
});
