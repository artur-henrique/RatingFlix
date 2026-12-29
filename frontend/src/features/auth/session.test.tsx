import { act, screen, waitFor } from "@testing-library/react";
import { useQuery } from "@tanstack/react-query";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteHeader } from "@/components/shared/site-header";
import { ApiError } from "@/lib/api-client";
import { renderApp, signIn } from "@/test/session";
import { useAuth } from "./auth-context";
import { clearStoredSession, getStoredSession } from "./session-storage";

function SessionStatus() {
  const { status, user } = useAuth();
  return <p>{user ? `${status}: ${user.username}` : status}</p>;
}

function RejectedQuery() {
  useQuery({
    queryKey: ["rejected"],
    queryFn: () => Promise.reject(new ApiError(401, "Unauthorized.")),
  });
  return <SessionStatus />;
}

describe("session", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it("restores a valid session", () => {
    signIn();
    renderApp(<SessionStatus />);

    expect(screen.getByText("authenticated: artur")).toBeInTheDocument();
  });

  it("does not restore an expired session", () => {
    signIn({ expiresIn: -1 });
    renderApp(<SessionStatus />);

    expect(screen.getByText("unauthenticated")).toBeInTheDocument();
  });

  it("ends when the backend rejects the token", async () => {
    signIn();
    renderApp(<RejectedQuery />);

    expect(await screen.findByText("unauthenticated")).toBeInTheDocument();
    expect(getStoredSession()).toBeNull();
  });

  it("removes the token left by the previous version", () => {
    window.localStorage.setItem("ratingflix:token", "old-token");
    renderApp(<SessionStatus />);

    expect(window.localStorage.getItem("ratingflix:token")).toBeNull();
  });

  it("signs out on the server, where the cookie can be removed", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    signIn();

    renderApp(<SiteHeader />);
    await userEvent.click(screen.getByRole("button", { name: "Sair" }));

    expect(await screen.findByText("Entrar")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/sessions", expect.objectContaining({ method: "DELETE" }));
  });

  it("does not pretend to have signed out when the server did not answer", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    signIn();

    renderApp(<SiteHeader />);
    await userEvent.click(screen.getByRole("button", { name: "Sair" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível sair.");
    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
  });

  it("discards cached data on sign out", async () => {
    let requests = 0;
    function CachedData() {
      const { data } = useQuery({
        queryKey: ["private"],
        queryFn: async () => `request ${++requests}`,
        staleTime: Infinity,
      });
      return <p>{data ?? "sem dados"}</p>;
    }

    signIn();
    const { rerender } = renderApp(<CachedData />);
    await screen.findByText("request 1");

    rerender(<SessionStatus />);
    act(() => clearStoredSession());
    rerender(<CachedData />);

    expect(screen.queryByText("request 1")).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("request 2")).toBeInTheDocument());
  });
});
