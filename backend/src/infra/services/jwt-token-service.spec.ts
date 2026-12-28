import jwt from "jsonwebtoken";
import { describe, expect, it } from "vitest";
import { JwtTokenService } from "./jwt-token-service.js";

const payload = { id: "user-1", username: "artur" };

describe("JwtTokenService", () => {
  const sut = new JwtTokenService("test-secret-value");

  it("should verify a token it signed", () => {
    expect(sut.verify(sut.sign(payload))).toStrictEqual(payload);
  });

  it("should reject a token signed with another secret", () => {
    expect(sut.verify(new JwtTokenService("another-secret").sign(payload))).toBeNull();
  });

  it("should reject an expired token", () => {
    const expired = jwt.sign({ sub: "user-1", username: "artur" }, "test-secret-value", { expiresIn: -1 });

    expect(sut.verify(expired)).toBeNull();
  });
});
