import { Env } from "./env.js";
import { BadgesRepository } from "./domain/repositories/badges-repository.js";
import { FollowsRepository } from "./domain/repositories/follows-repository.js";
import { ReviewsRepository } from "./domain/repositories/reviews-repository.js";
import { UserBadgesRepository } from "./domain/repositories/user-badges-repository.js";
import { UsersRepository } from "./domain/repositories/users-repository.js";
import { VotesRepository } from "./domain/repositories/votes-repository.js";
import { Clock } from "./domain/services/clock.js";
import { Logger } from "./domain/services/logger.js";
import { MovieService } from "./domain/services/movie-service.js";
import { PasswordHasher } from "./domain/services/password-hasher.js";
import { TokenService } from "./domain/services/token-service.js";
import { AuthenticateUserUseCase } from "./domain/use-cases/authenticate-user.js";
import { CreateReviewUseCase } from "./domain/use-cases/create-review.js";
import { DeleteReviewUseCase } from "./domain/use-cases/delete-review.js";
import { FollowUserUseCase } from "./domain/use-cases/follow-user.js";
import { GetMovieDetailsUseCase } from "./domain/use-cases/get-movie-details.js";
import { GetMovieReviewsUseCase } from "./domain/use-cases/get-movie-reviews.js";
import { GetMyReviewUseCase } from "./domain/use-cases/get-my-review.js";
import { GetUserFeedUseCase } from "./domain/use-cases/get-user-feed.js";
import { GetUserProfileUseCase } from "./domain/use-cases/get-user-profile.js";
import { RecalculateUserGamificationUseCase } from "./domain/use-cases/recalculate-user-gamification.js";
import { RefreshActivityBadgesUseCase } from "./domain/use-cases/refresh-activity-badges.js";
import { RegisterUserUseCase } from "./domain/use-cases/register-user.js";
import { SearchMoviesUseCase } from "./domain/use-cases/search-movies.js";
import { UpdateReviewUseCase } from "./domain/use-cases/update-review.js";
import { VoteOnReviewUseCase } from "./domain/use-cases/vote-on-review.js";
import { PrismaBadgesRepository } from "./infra/database/prisma/repositories/prisma-badges-repository.js";
import { PrismaFollowsRepository } from "./infra/database/prisma/repositories/prisma-follows-repository.js";
import { PrismaReviewsRepository } from "./infra/database/prisma/repositories/prisma-reviews-repository.js";
import { PrismaUserBadgesRepository } from "./infra/database/prisma/repositories/prisma-user-badges-repository.js";
import { PrismaUsersRepository } from "./infra/database/prisma/repositories/prisma-users-repository.js";
import { PrismaVotesRepository } from "./infra/database/prisma/repositories/prisma-votes-repository.js";
import { BcryptPasswordHasher } from "./infra/services/bcrypt-password-hasher.js";
import { JwtTokenService } from "./infra/services/jwt-token-service.js";
import { TmdbMovieService } from "./infra/services/tmdb-movie-service.js";

export interface Dependencies {
  usersRepository: UsersRepository;
  reviewsRepository: ReviewsRepository;
  votesRepository: VotesRepository;
  badgesRepository: BadgesRepository;
  userBadgesRepository: UserBadgesRepository;
  followsRepository: FollowsRepository;
  movieService: MovieService;
  tokenService: TokenService;
  passwordHasher: PasswordHasher;
  logger: Logger;
  clock: Clock;
}

export function makeDependencies(env: Env, logger: Logger): Dependencies {
  return {
    usersRepository: new PrismaUsersRepository(),
    reviewsRepository: new PrismaReviewsRepository(),
    votesRepository: new PrismaVotesRepository(),
    badgesRepository: new PrismaBadgesRepository(),
    userBadgesRepository: new PrismaUserBadgesRepository(),
    followsRepository: new PrismaFollowsRepository(),
    movieService: new TmdbMovieService(env.TMDB_API_BEARER_TOKEN),
    tokenService: new JwtTokenService(env.JWT_SECRET),
    passwordHasher: new BcryptPasswordHasher(),
    logger,
    clock: () => new Date(),
  };
}

export type UseCases = ReturnType<typeof makeUseCases>;

export function makeUseCases(deps: Dependencies) {
  const recalculateUserGamification = new RecalculateUserGamificationUseCase(
    deps.reviewsRepository,
    deps.votesRepository,
    deps.badgesRepository,
    deps.userBadgesRepository,
    deps.logger,
    deps.clock
  );

  return {
    refreshActivityBadges: new RefreshActivityBadgesUseCase(
      deps.reviewsRepository,
      deps.userBadgesRepository,
      recalculateUserGamification
    ),
    registerUser: new RegisterUserUseCase(deps.usersRepository, deps.passwordHasher, deps.clock),
    authenticateUser: new AuthenticateUserUseCase(
      deps.usersRepository,
      deps.passwordHasher,
      deps.tokenService,
      deps.logger
    ),
    createReview: new CreateReviewUseCase(
      deps.reviewsRepository,
      recalculateUserGamification,
      deps.movieService,
      deps.logger,
      deps.clock
    ),
    updateReview: new UpdateReviewUseCase(deps.reviewsRepository, deps.clock),
    deleteReview: new DeleteReviewUseCase(deps.reviewsRepository, recalculateUserGamification),
    voteOnReview: new VoteOnReviewUseCase(
      deps.votesRepository,
      deps.reviewsRepository,
      recalculateUserGamification,
      deps.clock
    ),
    getMovieReviews: new GetMovieReviewsUseCase(deps.reviewsRepository, deps.votesRepository),
    getMyReview: new GetMyReviewUseCase(deps.reviewsRepository),
    getUserFeed: new GetUserFeedUseCase(deps.followsRepository, deps.reviewsRepository, deps.votesRepository),
    getUserProfile: new GetUserProfileUseCase(
      deps.usersRepository,
      deps.reviewsRepository,
      deps.votesRepository,
      deps.userBadgesRepository,
      deps.followsRepository
    ),
    followUser: new FollowUserUseCase(deps.followsRepository, deps.usersRepository),
    searchMovies: new SearchMoviesUseCase(deps.movieService),
    getMovieDetails: new GetMovieDetailsUseCase(deps.movieService),
  };
}
