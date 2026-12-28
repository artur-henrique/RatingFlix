import { FastifyInstance } from "fastify";
import { UseCases } from "../../container.js";
import { TokenService } from "../../domain/services/token-service.js";
import { AuthenticateUserController } from "./controllers/authenticate-user-controller.js";
import { DeleteReviewController } from "./controllers/delete-review-controller.js";
import { FollowUserController } from "./controllers/follow-user-controller.js";
import { GetMovieDetailsController } from "./controllers/get-movie-details-controller.js";
import { GetMovieReviewsController } from "./controllers/get-movie-reviews-controller.js";
import { GetMyReviewController } from "./controllers/get-my-review-controller.js";
import { GetUserFeedController } from "./controllers/get-user-feed-controller.js";
import { GetUserProfileController } from "./controllers/get-user-profile-controller.js";
import { RegisterReviewController } from "./controllers/register-review-controller.js";
import { RegisterUserController } from "./controllers/register-user-controller.js";
import { SearchMoviesController } from "./controllers/search-movies-controller.js";
import { UpdateReviewController } from "./controllers/update-review-controller.js";
import { VoteOnReviewController } from "./controllers/vote-on-review-controller.js";
import { makeAuthenticate, makeAuthenticateOptional } from "./middlewares/authenticate.js";

// Bem abaixo do limite geral: são as rotas que permitem adivinhar senhas e
// criar contas em massa, e cada chamada custa um cálculo de bcrypt.
const CREDENTIALS_RATE_LIMIT = { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } };

interface RoutesOptions {
  useCases: UseCases;
  tokenService: TokenService;
}

export async function appRoutes(app: FastifyInstance, { useCases, tokenService }: RoutesOptions) {
  const optionalAuth = { preHandler: [makeAuthenticateOptional(tokenService)] };
  const requiredAuth = { preHandler: [makeAuthenticate(tokenService)] };

  app.get("/", async () => {
    return { message: "Welcome to RatingFlix API! 🍿" };
  });

  app.post("/users", CREDENTIALS_RATE_LIMIT, new RegisterUserController(useCases.registerUser).handle);
  app.post("/sessions", CREDENTIALS_RATE_LIMIT, new AuthenticateUserController(useCases.authenticateUser).handle);

  // Public routes (authentication optional: logged-in requests get extra
  // fields like isFollowing / votes.myVote, anonymous requests still work)
  app.get("/profiles/:username", optionalAuth, new GetUserProfileController(useCases.getUserProfile).handle);
  app.get("/movies/:tmdbId/reviews", optionalAuth, new GetMovieReviewsController(useCases.getMovieReviews).handle);

  // TMDB External API Catalog routes
  app.get("/movies/search", new SearchMoviesController(useCases.searchMovies).handle);
  app.get("/movies/:mediaType/:id", new GetMovieDetailsController(useCases.getMovieDetails).handle);

  // Authenticated routes
  app.post("/reviews", requiredAuth, new RegisterReviewController(useCases.createReview).handle);
  app.put("/reviews/:reviewId", requiredAuth, new UpdateReviewController(useCases.updateReview).handle);
  app.delete("/reviews/:reviewId", requiredAuth, new DeleteReviewController(useCases.deleteReview).handle);
  app.post("/reviews/:reviewId/votes", requiredAuth, new VoteOnReviewController(useCases.voteOnReview).handle);
  app.post("/profiles/:userId/follow", requiredAuth, new FollowUserController(useCases.followUser).handle);
  app.get("/movies/:tmdbId/reviews/me", requiredAuth, new GetMyReviewController(useCases.getMyReview).handle);
  app.get("/feed", requiredAuth, new GetUserFeedController(useCases.getUserFeed).handle);
}
