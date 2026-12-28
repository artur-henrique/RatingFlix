import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-client";
import { renderApp, signIn, TOKEN_KEY } from "@/test/session";
import * as api from "./api";
import { ReviewsSection } from "./reviews-section";
import type { Review, ReviewWithAuthor } from "./types";

vi.mock("./api");

const PER_PAGE = 10;

const myReview: Review = {
  id: "mine",
  userId: "me",
  tmdbId: "603",
  mediaType: "movie",
  rating: 4,
  content: "Minha opinião",
  movieTitle: "Matrix",
  moviePosterPath: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function reviewBy(author: string, votes: ReviewWithAuthor["votes"]): ReviewWithAuthor {
  return { ...myReview, id: `by-${author}`, author: { id: author, username: author, avatarUrl: null }, votes };
}

function mockList(items: ReviewWithAuthor[], total = items.length) {
  vi.mocked(api.getMovieReviews).mockImplementation(async (_id, _type, page = 1) => ({
    reviews: { items, total, page, perPage: PER_PAGE },
  }));
}

const renderSection = () => renderApp(<ReviewsSection tmdbId="603" mediaType="movie" />);

describe("ReviewsSection", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.localStorage.clear();
    vi.mocked(api.getMyReview).mockResolvedValue({ review: null });
  });

  it("identifies the reader, so their own vote comes back marked", async () => {
    const token = signIn();
    mockList([reviewBy("maria", { upvotes: 1, downvotes: 0, myVote: "upvote" })]);

    renderSection();

    expect(await screen.findByRole("button", { name: "Votar a favor (1)", pressed: true })).toBeInTheDocument();
    expect(api.getMovieReviews).toHaveBeenCalledWith("603", "movie", 1, token);
  });

  it("switches a vote without counting it twice", async () => {
    signIn();
    mockList([reviewBy("maria", { upvotes: 1, downvotes: 0, myVote: "upvote" })]);
    vi.mocked(api.voteOnReview).mockResolvedValue({ voted: true, type: "downvote" });

    renderSection();
    await userEvent.click(await screen.findByRole("button", { name: "Votar contra (0)" }));

    expect(await screen.findByRole("button", { name: "Votar contra (1)", pressed: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Votar a favor (0)", pressed: false })).toBeInTheDocument();
  });

  it("keeps the vote after leaving the screen and coming back", async () => {
    signIn();
    mockList([reviewBy("maria", { upvotes: 0, downvotes: 0, myVote: null })]);
    vi.mocked(api.voteOnReview).mockResolvedValue({ voted: true, type: "upvote" });

    const { rerender } = renderSection();
    await userEvent.click(await screen.findByRole("button", { name: "Votar a favor (0)" }));
    await screen.findByRole("button", { name: "Votar a favor (1)" });
    vi.mocked(api.getMovieReviews).mockReturnValue(new Promise(() => {}));
    rerender(<p>Outra tela</p>);
    rerender(<ReviewsSection tmdbId="603" mediaType="movie" />);

    expect(screen.getByRole("button", { name: "Votar a favor (1)", pressed: true })).toBeInTheDocument();
  });

  it("tells the user when a vote fails", async () => {
    signIn();
    mockList([reviewBy("maria", { upvotes: 0, downvotes: 0, myVote: null })]);
    vi.mocked(api.voteOnReview).mockRejectedValue(new ApiError(500, "Internal server error."));

    renderSection();
    await userEvent.click(await screen.findByRole("button", { name: "Votar a favor (0)" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível registrar seu voto.");
  });

  it("lets the author edit a review that is not on the current page", async () => {
    signIn();
    mockList([reviewBy("maria", { upvotes: 0, downvotes: 0, myVote: null })], 30);
    vi.mocked(api.getMyReview).mockResolvedValue({ review: myReview });

    renderSection();

    expect(await screen.findByRole("button", { name: "Atualizar crítica" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /sua crítica/i })).toHaveValue("Minha opinião");
    expect(screen.getByRole("radio", { name: "4 estrelas" })).toBeChecked();
  });

  it("waits to know whether a review exists before offering the form", async () => {
    signIn();
    mockList([]);
    vi.mocked(api.getMyReview).mockReturnValue(new Promise(() => {}));

    renderSection();

    expect(await screen.findByText("Carregando sua crítica...")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("requires a rating, then publishes the review", async () => {
    const token = signIn();
    mockList([]);
    vi.mocked(api.createReview).mockResolvedValue({ review: myReview });

    renderSection();
    await userEvent.click(await screen.findByRole("button", { name: "Publicar crítica" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Escolha uma nota de 1 a 5.");

    await userEvent.click(within(screen.getByRole("group", { name: "Nota" })).getByRole("radio", { name: "5 estrelas" }));
    await userEvent.click(screen.getByRole("button", { name: "Publicar crítica" }));

    await waitFor(() =>
      expect(api.createReview).toHaveBeenCalledWith(
        { tmdbId: "603", mediaType: "movie", rating: 5, content: undefined },
        token
      )
    );
  });

  it("keeps the vote when an older fetch finishes after it", async () => {
    signIn();
    const stale = reviewBy("maria", { upvotes: 0, downvotes: 0, myVote: null });
    mockList([stale]);
    vi.mocked(api.voteOnReview).mockResolvedValue({ voted: true, type: "upvote" });

    renderSection();
    await screen.findByRole("button", { name: "Votar a favor (0)" });

    let finishOldFetch = () => {};
    vi.mocked(api.getMovieReviews).mockReturnValue(
      new Promise((resolve) => {
        finishOldFetch = () => resolve({ reviews: { items: [stale], total: 1, page: 1, perPage: PER_PAGE } });
      })
    );
    act(() => {
      window.dispatchEvent(new Event("visibilitychange"));
    });
    await waitFor(() => expect(api.getMovieReviews).toHaveBeenCalledTimes(2));
    await userEvent.click(screen.getByRole("button", { name: "Votar a favor (0)" }));
    await screen.findByRole("button", { name: "Votar a favor (1)" });
    await act(async () => {
      finishOldFetch();
      // O TanStack Query avisa os componentes no próximo ciclo do event loop.
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    expect(screen.getByRole("button", { name: "Votar a favor (1)", pressed: true })).toBeInTheDocument();
  });

  it("ends the session when a vote is refused for an invalid token", async () => {
    signIn();
    mockList([reviewBy("maria", { upvotes: 0, downvotes: 0, myVote: null })]);
    vi.mocked(api.voteOnReview).mockRejectedValue(new ApiError(401, "Unauthorized."));

    renderSection();
    await userEvent.click(await screen.findByRole("button", { name: "Votar a favor (0)" }));

    await waitFor(() => expect(window.localStorage.getItem(TOKEN_KEY)).toBeNull());
  });

  it("keeps the pagination on screen while the next page loads", async () => {
    mockList([reviewBy("maria", { upvotes: 0, downvotes: 0, myVote: null })], 30);

    renderSection();
    const next = await screen.findByRole("button", { name: "Próxima" });
    vi.mocked(api.getMovieReviews).mockReturnValue(new Promise(() => {}));
    await userEvent.click(next);

    expect(screen.getByText("Página 2 de 3")).toBeInTheDocument();
    expect(next).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Carregando críticas...");
  });

  it("keeps the form buttons closed until the saved review is loaded", async () => {
    signIn();
    mockList([]);
    vi.mocked(api.createReview).mockResolvedValue({ review: myReview });

    renderSection();
    await screen.findByRole("button", { name: "Publicar crítica" });
    let finishReload = () => {};
    vi.mocked(api.getMyReview).mockReturnValue(
      new Promise((resolve) => {
        finishReload = () => resolve({ review: myReview });
      })
    );
    await userEvent.click(within(screen.getByRole("group", { name: "Nota" })).getByRole("radio", { name: "5 estrelas" }));
    await userEvent.click(screen.getByRole("button", { name: "Publicar crítica" }));
    await waitFor(() => expect(api.createReview).toHaveBeenCalled());
    await act(async () => {});

    expect(screen.getByRole("button", { name: "Publicar crítica" })).toBeDisabled();
    await act(async () => finishReload());
    expect(await screen.findByRole("button", { name: "Atualizar crítica" })).toBeEnabled();
  });

  it("announces a loading failure", async () => {
    vi.mocked(api.getMovieReviews).mockRejectedValue(new ApiError(400, "Bad request"));

    renderSection();

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar isso agora.");
  });

  it("goes back a page when the last one no longer exists", async () => {
    const items = [reviewBy("maria", { upvotes: 0, downvotes: 0, myVote: null })];
    vi.mocked(api.getMovieReviews).mockImplementation(async (_id, _type, page = 1) => ({
      reviews: { items: page === 1 ? items : [], total: page === 1 ? 11 : 10, page, perPage: PER_PAGE },
    }));

    renderSection();
    await userEvent.click(await screen.findByRole("button", { name: "Próxima" }));

    expect(await screen.findByText("maria")).toBeInTheDocument();
    expect(screen.queryByText(/ainda não há críticas/i)).not.toBeInTheDocument();
  });
});
