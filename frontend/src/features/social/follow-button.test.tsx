import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getStoredSession } from "@/features/auth/session-storage";
import { getUserProfile } from "@/features/profile/api";
import type { ProfileResponse } from "@/features/profile/types";
import { ApiError } from "@/lib/api-client";
import { renderApp, signIn } from "@/test/session";
import { toggleFollow } from "./api";
import { FollowButton } from "./follow-button";

vi.mock("./api");
vi.mock("@/features/profile/api");

function profile(isFollowing: boolean | null): ProfileResponse {
  return {
    profile: { id: "maria", username: "maria", avatarUrl: null, createdAt: "", score: 0, badges: [], isFollowing },
    reviews: { items: [], total: 0, page: 1, perPage: 10 },
  };
}

const renderButton = () => renderApp(<FollowButton profileUserId="maria" profileUsername="maria" />);

describe("FollowButton", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.localStorage.clear();
    signIn();
  });

  it("toggles once the current state is known", async () => {
    vi.mocked(getUserProfile).mockResolvedValue(profile(false));
    vi.mocked(toggleFollow).mockResolvedValue({ following: true });

    renderButton();
    expect(screen.getByRole("button", { name: "Seguir" })).toBeDisabled();
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Seguir" })).toBeEnabled());
    await userEvent.click(screen.getByRole("button", { name: "Seguir" }));

    expect(await screen.findByRole("button", { name: "Deixar de seguir" })).toBeEnabled();
  });

  it("does not offer to follow when the current state is unknown", async () => {
    vi.mocked(getUserProfile).mockRejectedValueOnce(new ApiError(400, "Bad request"));
    vi.mocked(getUserProfile).mockResolvedValue(profile(true));

    renderButton();
    await userEvent.click(await screen.findByRole("button", { name: "Recarregar" }));

    expect(await screen.findByRole("button", { name: "Deixar de seguir" })).toBeEnabled();
    expect(toggleFollow).not.toHaveBeenCalled();
  });

  // O backend trata um token recusado como visitante nas rotas públicas.
  it("ends the session when the API no longer recognises the reader", async () => {
    vi.mocked(getUserProfile).mockResolvedValue(profile(null));

    renderButton();

    await vi.waitFor(() => expect(screen.queryByRole("button")).not.toBeInTheDocument());
    expect(getStoredSession()).toBeNull();
  });
});
