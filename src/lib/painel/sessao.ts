import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { criarClienteServidor } from "../supabase/servidor";
import { supabaseConfigurado } from "../supabase/config";

export type LojaDoMembro = {
  id: string;
  slug: string;
  nome: string;
  papel: "dono" | "atendente";
};

export type ContextoPainel = {
  usuario: { id: string; email: string };
  /** Lojas a que o usuário tem acesso. No MVP, normalmente uma. */
  lojas: LojaDoMembro[];
};

/**
 * Camada de acesso do painel: valida a sessão e devolve só o necessário.
 * Lê cookies, então só pode ser chamada dentro de <Suspense> ou em Server Actions.
 * `cache` evita repetir a consulta quando layout e página chamam na mesma requisição.
 */
export const obterContextoPainel = cache(async (): Promise<ContextoPainel> => {
  if (!supabaseConfigurado()) redirect("/entrar");

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) redirect("/entrar");

  const usuarioId = data.claims.sub;
  const { data: vinculos, error: erroVinculos } = await supabase
    .from("membros")
    .select("papel, lojas ( id, slug, nome )")
    .eq("usuario_id", usuarioId);

  if (erroVinculos) {
    throw new Error(`Falha ao buscar as lojas do usuário: ${erroVinculos.message}`);
  }

  const lojas = (
    (vinculos ?? []) as unknown as {
      papel: LojaDoMembro["papel"];
      lojas: Omit<LojaDoMembro, "papel"> | null;
    }[]
  )
    .filter((v) => v.lojas !== null)
    .map((v) => ({ ...v.lojas!, papel: v.papel }));

  return {
    usuario: { id: usuarioId, email: String(data.claims.email ?? "") },
    lojas,
  };
});

/** Loja ativa no painel. Sem vínculo, devolve null e a página explica o que fazer. */
export async function obterLojaAtual(): Promise<LojaDoMembro | null> {
  const { lojas } = await obterContextoPainel();
  return lojas[0] ?? null;
}
