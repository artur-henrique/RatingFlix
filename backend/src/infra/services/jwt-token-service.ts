import jwt from "jsonwebtoken";
import { z } from "zod";
import { TokenPayload, TokenService } from "../../domain/services/token-service.js";

const claimsSchema = z.object({ sub: z.string(), username: z.string() });

export class JwtTokenService implements TokenService {
  constructor(private secret: string) {}

  sign({ id, username }: TokenPayload): string {
    return jwt.sign({ sub: id, username }, this.secret, { algorithm: "HS256", expiresIn: "1d" });
  }

  verify(token: string): TokenPayload | null {
    try {
      const claims = claimsSchema.parse(jwt.verify(token, this.secret, { algorithms: ["HS256"] }));
      return { id: claims.sub, username: claims.username };
    } catch {
      // Assinatura, prazo ou formato inválido têm o mesmo significado aqui.
      return null;
    }
  }
}
