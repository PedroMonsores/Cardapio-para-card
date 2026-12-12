"use server";

import { contextoDaAcao, erroDoBanco, falha, publicarMudanca, type Resultado } from "@/lib/painel/acao";
import { esquemaBairros, esquemaLoja, primeiroErro } from "@/lib/painel/esquemas";
import { caminhoDaFoto } from "@/lib/painel/fotos";

/** Dados, horários e regras de pedido da loja (RF-27). */
export async function salvarLoja(entrada: unknown): Promise<Resultado> {
  const dados = esquemaLoja.safeParse(entrada);
  if (!dados.success) return falha(primeiroErro(dados.error));
  const d = dados.data;
  const { loja, supabase } = await contextoDaAcao();

  if (d.logoUrl && !caminhoDaFoto(d.logoUrl)?.startsWith(`${loja.id}/`)) return falha("Logo inválida.");

  const { data: anterior } = await supabase.from("lojas").select("logo_url").eq("id", loja.id).single();

  const { error } = await supabase
    .from("lojas")
    .update({
      nome: d.nome,
      logo_url: d.logoUrl,
      whatsapp: d.whatsapp,
      horarios: d.horarios,
      aberta_manual: d.abertaManual,
      pedido_minimo_centavos: d.pedidoMinimoCentavos,
      formas_pagamento: d.formasPagamento,
      chave_pix: d.chavePix,
      cidade: d.cidade,
    })
    .eq("id", loja.id);
  if (error) return erroDoBanco("salvarLoja", error);

  const logoAntiga = anterior?.logo_url as string | null | undefined;
  if (logoAntiga && logoAntiga !== d.logoUrl) {
    const caminho = caminhoDaFoto(logoAntiga);
    if (caminho) await supabase.storage.from("fotos").remove([caminho]);
  }

  publicarMudanca(loja.slug);
  return { ok: true };
}

/** Lista de bairros e taxas: atualiza os que ficaram, cria os novos e remove os que saíram. */
export async function salvarBairros(entrada: unknown): Promise<Resultado> {
  const dados = esquemaBairros.safeParse(entrada);
  if (!dados.success) return falha(primeiroErro(dados.error));
  const { loja, supabase } = await contextoDaAcao();

  const { data: existentes, error: erroLeitura } = await supabase.from("bairros").select("id").eq("loja_id", loja.id);
  if (erroLeitura) return erroDoBanco("salvarBairros (ler)", erroLeitura);
  const idsExistentes = new Set(existentes.map((b) => b.id as string));
  const mantidos = new Set(dados.data.filter((b) => b.id && idsExistentes.has(b.id)).map((b) => b.id as string));

  // Remove primeiro, para um bairro renomeado não esbarrar no nome de um removido.
  const remover = [...idsExistentes].filter((id) => !mantidos.has(id));
  if (remover.length > 0) {
    const { error } = await supabase.from("bairros").delete().in("id", remover).eq("loja_id", loja.id);
    if (error) return erroDoBanco("salvarBairros (remover)", error);
  }

  for (const bairro of dados.data) {
    const campos = { nome: bairro.nome, taxa_centavos: bairro.taxaCentavos };
    const { error } =
      bairro.id && mantidos.has(bairro.id)
        ? await supabase.from("bairros").update(campos).eq("id", bairro.id).eq("loja_id", loja.id)
        : await supabase.from("bairros").insert({ ...campos, loja_id: loja.id });
    if (error) return erroDoBanco("salvarBairros", error);
  }

  publicarMudanca(loja.slug);
  return { ok: true };
}
