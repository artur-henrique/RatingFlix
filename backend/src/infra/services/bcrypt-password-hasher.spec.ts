import bcrypt from "bcryptjs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BcryptPasswordHasher } from "./bcrypt-password-hasher.js";

describe("BcryptPasswordHasher", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should hash with cost 10 by default", async () => {
    expect(bcrypt.getRounds(await new BcryptPasswordHasher().hash("password123"))).toBe(10);
  });

  // Sem isto, a resposta mais rápida revelaria quais e-mails não têm conta.
  it("should spend the same work when there is no account", async () => {
    const compare = vi.spyOn(bcrypt, "compare");

    expect(await new BcryptPasswordHasher(4).compare("password123", null)).toBe(false);

    expect(compare).toHaveBeenCalledWith("password123", expect.stringMatching(/^\$2b\$04\$/));
  });

  it("should ask for a new hash only when the stored one is weaker", async () => {
    const weak = await new BcryptPasswordHasher(4).hash("password123");
    const strong = await new BcryptPasswordHasher(6).hash("password123");
    const sut = new BcryptPasswordHasher(5);

    expect(sut.needsRehash(weak)).toBe(true);
    expect(sut.needsRehash(strong)).toBe(false);
  });
});
