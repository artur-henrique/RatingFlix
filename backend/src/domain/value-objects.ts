import { z } from "zod";

// Só dígitos, sem zero à esquerda: o ID entra na URL do TMDB, e "550" e "0550"
// permitiriam duas críticas do mesmo filme.
export const tmdbIdSchema = z.string().regex(/^[1-9]\d{0,9}$/, "Invalid TMDB ID");

export const mediaTypeSchema = z.enum(["movie", "tv"]);

export type MediaType = z.infer<typeof mediaTypeSchema>;

export const emailSchema = z.string().trim().toLowerCase().email("Invalid email format");
