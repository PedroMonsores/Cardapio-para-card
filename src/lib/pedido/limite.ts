import "server-only";
import { createHash } from "node:crypto";

/** No máximo 5 pedidos do mesmo IP para a mesma loja em 10 minutos. */
export const LIMITE_PEDIDOS = { quantidade: 5, minutos: 10 } as const;

/** IP do cliente a partir dos cabeçalhos da Vercel/proxy; null quando não há. */
export function ipDaRequisicao(cabecalhos: Headers): string | null {
  const encaminhado = cabecalhos.get("x-forwarded-for")?.split(",")[0]?.trim();
  return encaminhado || cabecalhos.get("x-real-ip") || null;
}

/**
 * Hash do IP com sal secreto: permite contar pedidos seguidos sem guardar o IP.
 * Sem o sal, não dá para voltar do hash ao IP testando todos os endereços.
 */
export function hashDoIp(ip: string, sal: string): string {
  return createHash("sha256").update(`${sal}:${ip}`).digest("hex").slice(0, 32);
}
