import { describe, it, expect, beforeEach } from "vitest";
import { AuthenticateUserUseCase } from "./authenticate-user.js";
import { InMemoryUsersRepository } from "../../test/repositories/in-memory-users-repository.js";
import { BcryptPasswordHasher } from "../../infra/services/bcrypt-password-hasher.js";
import { JwtTokenService } from "../../infra/services/jwt-token-service.js";
import { SilentLogger } from "../../test/services/silent-logger.js";
import { User } from "../entities/user.js";
import { InvalidCredentialsError } from "../errors/invalid-credentials-error.js";
import { NOW } from "../../test/services/fixed-clock.js";

let usersRepository: InMemoryUsersRepository;
const passwordHasher = new BcryptPasswordHasher(4);
const tokenService = new JwtTokenService("test-secret-value");
let logger: SilentLogger;
let sut: AuthenticateUserUseCase; // System Under Test

describe("Authenticate User Use Case", () => {
  beforeEach(async () => {
    usersRepository = new InMemoryUsersRepository();
    logger = new SilentLogger();
    sut = new AuthenticateUserUseCase(usersRepository, passwordHasher, tokenService, logger);

    // Pre-create a user to authenticate against in tests
    const passwordHash = await passwordHasher.hash("correct-password");
    const user = new User({
      username: "john_doe",
      email: "john@example.com",
      passwordHash,
      createdAt: NOW,
    });

    await usersRepository.create(user);
  });

  it("should be able to authenticate with correct credentials", async () => {
    const { user, token } = await sut.execute({
      email: "john@example.com",
      password: "correct-password",
    });

    expect(user.id).toStrictEqual(expect.any(String));
    expect(user.email).toBe("john@example.com");
    expect(token).toStrictEqual(expect.any(String));

    // Decode token and verify details
    expect(tokenService.verify(token)).toStrictEqual({ id: user.id, username: "john_doe" });
  });

  it("should not be able to authenticate with a non-existent email", async () => {
    await expect(() =>
      sut.execute({
        email: "non-existent@example.com",
        password: "correct-password",
      })
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
  });

  it("should not be able to authenticate with an incorrect password", async () => {
    await expect(() =>
      sut.execute({
        email: "john@example.com",
        password: "wrong-password",
      })
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
  });

  const credentials = { email: "john@example.com", password: "correct-password" };
  const storedHash = async () => (await usersRepository.findByEmail(credentials.email))!.passwordHash;
  const strongerSut = () =>
    new AuthenticateUserUseCase(usersRepository, new BcryptPasswordHasher(5), tokenService, logger);

  it("should strengthen an outdated password hash on a successful login", async () => {
    await strongerSut().execute(credentials);

    expect(await storedHash()).toMatch(/^\$2b\$05\$/);
    await expect(strongerSut().execute(credentials)).resolves.toBeDefined();
  });

  it("should keep the stored hash when the password is wrong", async () => {
    const before = await storedHash();

    await expect(strongerSut().execute({ ...credentials, password: "wrong-password" })).rejects.toBeInstanceOf(
      InvalidCredentialsError
    );

    expect(await storedHash()).toBe(before);
  });

  it("should still sign in when the new hash cannot be saved", async () => {
    usersRepository.updatePasswordHash = async () => {
      throw new Error("database is down");
    };

    await expect(strongerSut().execute(credentials)).resolves.toBeDefined();
    expect(logger.errors).toHaveLength(1);
  });
});
