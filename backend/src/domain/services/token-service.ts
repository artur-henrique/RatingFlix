export interface TokenPayload {
  id: string;
  username: string;
}

export interface TokenService {
  sign(payload: TokenPayload): string;
  verify(token: string): TokenPayload | null; // null = inválido ou expirado
}
