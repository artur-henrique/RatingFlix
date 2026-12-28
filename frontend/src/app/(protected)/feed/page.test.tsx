import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as reviewsApi from "@/features/reviews/api";
import type { ReviewWithAuthor } from "@/features/reviews/types";
import { getFeed } from "@/features/social/api";
import { renderApp, signIn } from "@/test/session";
import FeedPage from "./page";

vi.mock("@/features/social/api");
vi.mock("@/features/reviews/api");

const review: ReviewWithAuthor = {
  id: "by-maria",
  tmdbId: "603",
  mediaType: "movie",
  rating: 4,
  content: "Ótimo",
  movieTitle: "Matrix",
  moviePosterPath: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  author: { id: "maria", username: "maria", avatarUrl: null },
  votes: { upvotes: 0, downvotes: 0, myVote: null },
};

describe("FeedPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.localStorage.clear();
    signIn();
    vi.mocked(getFeed).mockResolvedValue({ reviews: { items: [review], total: 30, page: 1, perPage: 10 } });
  });

  it("shows the vote on the review it was given to", async () => {
    vi.mocked(reviewsApi.voteOnReview).mockResolvedValue({ voted: true, type: "upvote" });

    renderApp(<FeedPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Votar a favor (0)" }));

    expect(await screen.findByRole("button", { name: "Votar a favor (1)", pressed: true })).toBeInTheDocument();
  });

  it("keeps the pagination on screen while the next page loads", async () => {
    renderApp(<FeedPage />);
    const next = await screen.findByRole("button", { name: "Próxima" });
    vi.mocked(getFeed).mockReturnValue(new Promise(() => {}));
    await userEvent.click(next);

    expect(screen.getByText("Página 2 de 3")).toBeInTheDocument();
    expect(next).toHaveFocus();
  });

  it("goes back when the page no longer exists", async () => {
    renderApp(<FeedPage />);
    const next = await screen.findByRole("button", { name: "Próxima" });
    vi.mocked(getFeed).mockImplementation(async (page) => ({
      reviews: { items: page === 1 ? [review] : [], total: page === 1 ? 11 : 10, page, perPage: 10 },
    }));
    await userEvent.click(next);

    expect(await screen.findByText("maria")).toBeInTheDocument();
    expect(screen.queryByText(/ainda não segue ninguém/i)).not.toBeInTheDocument();
  });
});
