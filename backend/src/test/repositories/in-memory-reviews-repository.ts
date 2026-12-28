import { ReviewAlreadyExistsError } from "../../domain/errors/review-already-exists-error.js";
import { ReviewNotFoundError } from "../../domain/errors/review-not-found-error.js";
import { Review } from "../../domain/entities/review.js";
import { ReviewsRepository, ReviewWithAuthor } from "../../domain/repositories/reviews-repository.js";
import { Paginated, PaginationParams } from "../../domain/repositories/pagination.js";
import { InMemoryUsersRepository } from "./in-memory-users-repository.js";
import { MediaType } from "../../domain/value-objects.js";

export class InMemoryReviewsRepository implements ReviewsRepository {
  public items: Review[] = [];

  constructor(private usersRepository?: InMemoryUsersRepository) {}

  async create(review: Review): Promise<Review> {
    if (await this.findByUserAndMedia(review.userId, review.tmdbId, review.mediaType)) {
      throw new ReviewAlreadyExistsError();
    }
    this.items.push(review);
    return review;
  }

  async save(review: Review): Promise<Review> {
    const index = this.items.findIndex((item) => item.id === review.id);
    if (index < 0) {
      throw new ReviewNotFoundError();
    }
    this.items[index] = review;
    return review;
  }

  async delete(id: string): Promise<void> {
    const index = this.items.findIndex((item) => item.id === id);
    if (index >= 0) {
      this.items.splice(index, 1);
    }
  }

  async findById(id: string): Promise<Review | null> {
    const review = this.items.find((item) => item.id === id);
    return review ?? null;
  }

  async findByUserAndMedia(userId: string, tmdbId: string, mediaType: MediaType): Promise<Review | null> {
    const review = this.items.find(
      (item) => item.userId === userId && item.tmdbId === tmdbId && item.mediaType === mediaType
    );
    return review ?? null;
  }

  async countByUserId(userId: string, since = new Date(0)): Promise<number> {
    return this.items.filter((item) => item.userId === userId && item.createdAt >= since).length;
  }

  async findAuthorIds(limit: number, after = ""): Promise<string[]> {
    const authorIds = [...new Set(this.items.map((item) => item.userId))].sort();
    return authorIds.filter((id) => id > after).slice(0, limit);
  }

  async findManyByMoviePaginated(
    tmdbId: string,
    mediaType: MediaType,
    { page, perPage }: PaginationParams
  ): Promise<Paginated<ReviewWithAuthor>> {
    const matching = this.items.filter((item) => item.tmdbId === tmdbId && item.mediaType === mediaType);
    return this.paginateWithAuthor(matching, page, perPage);
  }

  async findManyByUserIdPaginated(userId: string, { page, perPage }: PaginationParams): Promise<Paginated<Review>> {
    const matching = this.items
      .filter((item) => item.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const start = (page - 1) * perPage;
    const items = matching.slice(start, start + perPage);

    return { items, total: matching.length, page, perPage };
  }

  async findManyByAuthorsPaginated(
    authorIds: string[],
    { page, perPage }: PaginationParams
  ): Promise<Paginated<ReviewWithAuthor>> {
    const matching = this.items.filter((item) => authorIds.includes(item.userId));
    return this.paginateWithAuthor(matching, page, perPage);
  }

  private paginateWithAuthor(matching: Review[], page: number, perPage: number): Paginated<ReviewWithAuthor> {
    const sorted = matching.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const start = (page - 1) * perPage;
    const items = sorted.slice(start, start + perPage).map((review) => {
      const author = this.usersRepository?.items.find((user) => user.id === review.userId);

      return {
        id: review.id,
        tmdbId: review.tmdbId,
        mediaType: review.mediaType,
        rating: review.rating,
        content: review.content,
        movieTitle: review.movieTitle,
        moviePosterPath: review.moviePosterPath,
        createdAt: review.createdAt,
        updatedAt: review.updatedAt,
        author: {
          id: author?.id ?? review.userId,
          username: author?.username ?? "unknown",
          avatarUrl: author?.avatarUrl ?? null,
        },
      };
    });

    return { items, total: sorted.length, page, perPage };
  }
}
