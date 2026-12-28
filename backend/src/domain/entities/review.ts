import { randomUUID } from "node:crypto";
import { MediaType } from "../value-objects.js";

export interface ReviewProps {
  id?: string;
  userId: string;
  tmdbId: string;
  mediaType: MediaType;
  rating: number; // 1 to 5
  content?: string | null;
  // Snapshot do filme/série, resolvido uma vez na criação da review.
  movieTitle?: string | null;
  moviePosterPath?: string | null;
  createdAt: Date;
  updatedAt?: Date; // sem edição, é a data de criação
}

function assertValidRating(rating: number): void {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error(`Rating must be a whole number between 1 and 5, received ${rating}.`);
  }
}

export class Review {
  private props: Required<ReviewProps>;

  constructor(props: ReviewProps) {
    assertValidRating(props.rating);

    this.props = {
      id: props.id ?? randomUUID(),
      userId: props.userId,
      tmdbId: props.tmdbId,
      mediaType: props.mediaType,
      rating: props.rating,
      content: props.content ?? null,
      movieTitle: props.movieTitle ?? null,
      moviePosterPath: props.moviePosterPath ?? null,
      createdAt: props.createdAt,
      updatedAt: props.updatedAt ?? props.createdAt,
    };
  }

  get id() {
    return this.props.id;
  }

  get userId() {
    return this.props.userId;
  }

  get tmdbId() {
    return this.props.tmdbId;
  }

  get mediaType() {
    return this.props.mediaType;
  }

  get rating() {
    return this.props.rating;
  }

  get content() {
    return this.props.content;
  }

  get movieTitle() {
    return this.props.movieTitle;
  }

  get moviePosterPath() {
    return this.props.moviePosterPath;
  }

  get createdAt() {
    return this.props.createdAt;
  }

  get updatedAt() {
    return this.props.updatedAt;
  }

  updateRatingAndContent(rating: number, content: string | null | undefined, now: Date) {
    assertValidRating(rating);
    this.props.rating = rating;
    this.props.content = content ?? null;
    this.props.updatedAt = now;
  }
}
