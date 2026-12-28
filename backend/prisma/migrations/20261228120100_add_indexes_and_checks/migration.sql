-- Listagem de críticas de um filme, mais recentes primeiro. Substitui o índice
-- só por tmdb_id, que não cobria o tipo de mídia nem a ordenação.
DROP INDEX "reviews_tmdb_id_idx";
CREATE INDEX "reviews_tmdb_id_media_type_created_at_id_idx" ON "reviews"("tmdb_id", "media_type", "created_at" DESC, "id" DESC);

-- Críticas de um usuário (perfil e feed), mais recentes primeiro.
CREATE INDEX "reviews_user_id_created_at_id_idx" ON "reviews"("user_id", "created_at" DESC, "id" DESC);

-- Votos de cada crítica exibida: o índice único começa por user_id e não serve.
CREATE INDEX "votes_review_id_idx" ON "votes"("review_id");

-- Chaves estrangeiras sem índice próprio: sem eles, excluir um usuário ou um
-- badge percorre a tabela inteira.
CREATE INDEX "follows_following_id_idx" ON "follows"("following_id");
CREATE INDEX "user_badges_badge_id_idx" ON "user_badges"("badge_id");

-- Regras que até aqui só a aplicação garantia.
ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_rating_check" CHECK ("rating" BETWEEN 1 AND 5),
  ADD CONSTRAINT "reviews_media_type_check" CHECK ("media_type" IN ('movie', 'tv'));
ALTER TABLE "votes" ADD CONSTRAINT "votes_type_check" CHECK ("type" IN ('upvote', 'downvote'));
ALTER TABLE "follows" ADD CONSTRAINT "follows_not_self_check" CHECK ("follower_id" <> "following_id");
