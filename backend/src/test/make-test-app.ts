import { AppOptions, buildApp } from "../app.js";
import { Dependencies } from "../container.js";
import { User } from "../domain/entities/user.js";
import { BcryptPasswordHasher } from "../infra/services/bcrypt-password-hasher.js";
import { JwtTokenService } from "../infra/services/jwt-token-service.js";
import { InMemoryBadgesRepository } from "./repositories/in-memory-badges-repository.js";
import { InMemoryFollowsRepository } from "./repositories/in-memory-follows-repository.js";
import { InMemoryReviewsRepository } from "./repositories/in-memory-reviews-repository.js";
import { InMemoryUserBadgesRepository } from "./repositories/in-memory-user-badges-repository.js";
import { InMemoryUsersRepository } from "./repositories/in-memory-users-repository.js";
import { InMemoryVotesRepository } from "./repositories/in-memory-votes-repository.js";
import { MockMovieService } from "./services/mock-movie-service.js";
import { SilentLogger } from "./services/silent-logger.js";

const MINIMUM_BCRYPT_COST = 4;

// A API inteira (rotas, autenticação, erros) sobre repositórios em memória.
export function makeTestApp(overrides: Partial<Dependencies> = {}, options: Partial<AppOptions> = {}) {
  const usersRepository = new InMemoryUsersRepository();
  const reviewsRepository = new InMemoryReviewsRepository(usersRepository);
  const badgesRepository = new InMemoryBadgesRepository();
  const tokenService = new JwtTokenService("test-secret-value");

  const deps = {
    usersRepository,
    reviewsRepository,
    votesRepository: new InMemoryVotesRepository(reviewsRepository),
    badgesRepository,
    userBadgesRepository: new InMemoryUserBadgesRepository(badgesRepository),
    followsRepository: new InMemoryFollowsRepository(),
    movieService: new MockMovieService(),
    tokenService,
    passwordHasher: new BcryptPasswordHasher(MINIMUM_BCRYPT_COST),
    logger: new SilentLogger(),
    clock: () => new Date(),
  };

  async function signIn(username: string) {
    const user = await usersRepository.create(
      new User({ username, email: `${username}@example.com`, passwordHash: "hash", createdAt: new Date() })
    );
    return { user, headers: { authorization: `Bearer ${tokenService.sign(user)}` } };
  }

  const app = buildApp({ ...deps, ...overrides }, { frontendUrl: "http://localhost:3000", ...options });

  return { app, deps, signIn };
}
