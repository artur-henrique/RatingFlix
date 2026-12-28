import { headers } from "next/headers";

/**
 * Só para Server Components: diz à API quem está visitando a página, para o
 * limite de requisições contar por visitante e não pelo IP do servidor do
 * Next.js. O segredo não tem o prefixo NEXT_PUBLIC_, então nunca chega ao
 * navegador.
 */
export async function visitorHeaders(): Promise<Record<string, string>> {
  const secret = process.env.SSR_SECRET;
  // Escrito pela Vercel, que descarta o valor que o visitante mandar.
  const visitorIp = (await headers()).get("x-real-ip");

  return secret && visitorIp ? { "x-ssr-secret": secret, "x-visitor-ip": visitorIp } : {};
}
