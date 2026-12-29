import { createHash, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { FastifyRequest } from "fastify";

const digest = (value: string) => createHash("sha256").update(value).digest();

// Os pedidos do site chegam pelo servidor do Next.js: sem isto, todos os
// visitantes dividiriam o limite do IP dele. O IP informado só vale junto com o
// segredo, senão qualquer cliente inventaria um IP novo a cada requisição.
export function makeRateLimitKey(ssrSecret?: string) {
  const expected = ssrSecret ? digest(ssrSecret) : null;

  return (request: FastifyRequest): string => {
    const { "x-ssr-secret": secret, "x-visitor-ip": visitorIp } = request.headers;

    if (!expected || typeof secret !== "string" || typeof visitorIp !== "string") return request.ip;
    if (!timingSafeEqual(digest(secret), expected) || !isIP(visitorIp)) return request.ip;

    return visitorIp;
  };
}
