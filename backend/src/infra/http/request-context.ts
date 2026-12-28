import { AsyncLocalStorage } from "node:async_hooks";

// Acompanha cada requisição para que os logs do domínio, que não conhece HTTP,
// saiam com o mesmo reqId dos logs do Fastify.
export const requestContext = new AsyncLocalStorage<{ reqId: string }>();
