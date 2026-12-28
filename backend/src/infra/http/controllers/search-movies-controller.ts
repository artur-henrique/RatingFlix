import { FastifyReply, FastifyRequest } from "fastify";
import { searchMoviesSchema, SearchMoviesUseCase } from "../../../domain/use-cases/search-movies.js";

export class SearchMoviesController {
  constructor(private searchMovies: SearchMoviesUseCase) {}

  handle = async (request: FastifyRequest, reply: FastifyReply) => {
    const { movies } = await this.searchMovies.execute(searchMoviesSchema.parse(request.query));

    return reply.status(200).send({ movies });
  };
}
