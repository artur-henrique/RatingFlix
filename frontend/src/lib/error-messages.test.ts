import { describe, expect, it } from "vitest";
import { ApiError } from "./api-client";
import { getErrorMessage } from "./error-messages";

describe("getErrorMessage", () => {
  it("translates a known backend code", () => {
    const error = new ApiError(409, "You have already reviewed this.", { code: "REVIEW_ALREADY_EXISTS" });

    expect(getErrorMessage(error, "Falhou.")).toBe("Você já avaliou este título.");
  });

  it("explains the request limit", () => {
    expect(getErrorMessage(new ApiError(429, "Rate limit exceeded"), "Falhou.")).toContain("Muitas tentativas");
  });

  it("never shows an unknown backend message", () => {
    expect(getErrorMessage(new ApiError(500, "Internal server error."), "Falhou.")).toBe("Falhou.");
    expect(getErrorMessage(new TypeError("Failed to fetch"), "Falhou.")).toBe("Falhou.");
  });
});
