import { act, screen, waitFor } from "@testing-library/react";
import { useQuery } from "@tanstack/react-query";
import { beforeEach, describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api-client";
import { renderApp, signIn } from "@/test/session";
import { useAuth } from "./auth-context";
import { clearStoredToken, getStoredToken } from "./token-storage";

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

  it("restores a valid token", () => {
    signIn();
    renderApp(<SessionStatus />);

    expect(screen.getByText("authenticated: artur")).toBeInTheDocument();
  });

  it("does not restore an expired token", () => {
    signIn({ expiresIn: -1 });
    renderApp(<SessionStatus />);

    expect(screen.getByText("unauthenticated")).toBeInTheDocument();
  });

  it("ends when the backend rejects the token", async () => {
    signIn();
    renderApp(<RejectedQuery />);

    expect(await screen.findByText("unauthenticated")).toBeInTheDocument();
    expect(getStoredToken()).toBeNull();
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
    act(() => clearStoredToken());
    rerender(<CachedData />);

    expect(screen.queryByText("request 1")).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("request 2")).toBeInTheDocument());
  });
});
