import "server-only";
import { updateTag } from "next/cache";
import { tagDaLoja } from "../cardapio";
import { criarClienteServidor } from "../supabase/servidor";
import { obterLojaAtual } from "./sessao";

export type Resultado = { ok: true } | { ok: false; mensagem: string };
export type ResultadoCom<T> = { ok: true; dados: T } | { ok: false; mensagem: string };

export const falha = (mensagem: string) => ({ ok: false as const, mensagem });

/**
 * Início de toda ação do painel: confere a sessão e a loja do usuário.
 * Mesmo assim, toda escrita filtra por loja_id e passa pela RLS.
 */
export async function contextoDaAcao() {
  const loja = await obterLojaAtual(); // sem sessão, redireciona para /entrar
  if (!loja) throw new Error("Usuário sem loja vinculada.");
  const supabase = await criarClienteServidor();
  return { loja, supabase };
}

/** Atualiza o cardápio público e o painel na hora (read-your-own-writes). */
export function publicarMudanca(slug: string) {
  updateTag(tagDaLoja(slug));
}

/** Converte erro do banco em mensagem para o dono, sem vazar detalhes. */
export function erroDoBanco(contexto: string, erro: { message: string; code?: string }) {
  console.error(contexto, erro);
  if (erro.code === "23505") return falha("Já existe um registro com esse nome.");
  if (erro.code === "42501") return falha("Você não tem permissão para essa alteração.");
  return falha("Não foi possível salvar agora. Tente de novo.");
}
