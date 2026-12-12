"use server";

import { z } from "zod";
import {
  contextoDaAcao,
  erroDoBanco,
  falha,
  publicarMudanca,
  type Resultado,
  type ResultadoCom,
} from "@/lib/painel/acao";
import { esquemaCategoria, esquemaGrupos, esquemaItem, primeiroErro } from "@/lib/painel/esquemas";
import { caminhoDaFoto } from "@/lib/painel/fotos";

const id = z.string().min(1).max(64);
const lerId = (valor: unknown) => id.safeParse(valor).success;

// ---------------------------------------------------------------------------
// Categorias (RF-23)
// ---------------------------------------------------------------------------

export async function criarCategoria(nome: string): Promise<Resultado> {
  const dados = esquemaCategoria.safeParse({ nome });
  if (!dados.success) return falha(primeiroErro(dados.error));
  const { loja, supabase } = await contextoDaAcao();

  const { data: ultima } = await supabase
    .from("categorias")
    .select("ordem")
    .eq("loja_id", loja.id)
    .order("ordem", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase
    .from("categorias")
    .insert({ loja_id: loja.id, nome: dados.data.nome, ordem: (ultima?.ordem ?? 0) + 1 });
  if (error) return erroDoBanco("criarCategoria", error);
  publicarMudanca(loja.slug);
  return { ok: true };
}

export async function renomearCategoria(categoriaId: string, nome: string): Promise<Resultado> {
  const dados = esquemaCategoria.safeParse({ nome });
  if (!lerId(categoriaId) || !dados.success) return falha(dados.success ? "Categoria inválida." : primeiroErro(dados.error));
  const { loja, supabase } = await contextoDaAcao();
  const { error } = await supabase.from("categorias").update({ nome: dados.data.nome }).eq("id", categoriaId).eq("loja_id", loja.id);
  if (error) return erroDoBanco("renomearCategoria", error);
  publicarMudanca(loja.slug);
  return { ok: true };
}

export async function alternarCategoriaVisivel(categoriaId: string, visivel: boolean): Promise<Resultado> {
  if (!lerId(categoriaId) || typeof visivel !== "boolean") return falha("Categoria inválida.");
  const { loja, supabase } = await contextoDaAcao();
  const { error } = await supabase.from("categorias").update({ visivel }).eq("id", categoriaId).eq("loja_id", loja.id);
  if (error) return erroDoBanco("alternarCategoriaVisivel", error);
  publicarMudanca(loja.slug);
  return { ok: true };
}

export async function moverCategoria(categoriaId: string, direcao: -1 | 1): Promise<Resultado> {
  if (!lerId(categoriaId) || (direcao !== -1 && direcao !== 1)) return falha("Categoria inválida.");
  const { loja, supabase } = await contextoDaAcao();
  const { data, error } = await supabase.from("categorias").select("id, ordem").eq("loja_id", loja.id).order("ordem");
  if (error) return erroDoBanco("moverCategoria", error);
  const novaOrdem = trocar(data.map((c) => c.id as string), categoriaId, direcao);
  if (!novaOrdem) return { ok: true };
  const erro = await gravarOrdem(supabase, "categorias", loja.id, novaOrdem);
  if (erro) return erroDoBanco("moverCategoria", erro);
  publicarMudanca(loja.slug);
  return { ok: true };
}

export async function excluirCategoria(categoriaId: string): Promise<Resultado> {
  if (!lerId(categoriaId)) return falha("Categoria inválida.");
  const { loja, supabase } = await contextoDaAcao();
  const { data: itens } = await supabase.from("itens").select("foto_url").eq("categoria_id", categoriaId).eq("loja_id", loja.id);
  const { error } = await supabase.from("categorias").delete().eq("id", categoriaId).eq("loja_id", loja.id);
  if (error) return erroDoBanco("excluirCategoria", error);
  await apagarFotos(supabase, (itens ?? []).map((i) => i.foto_url as string | null));
  publicarMudanca(loja.slug);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Itens: ações rápidas da lista (RF-25, RF-26)
// ---------------------------------------------------------------------------

export async function alterarPreco(itemId: string, precoCentavos: number): Promise<Resultado> {
  if (!lerId(itemId) || !Number.isInteger(precoCentavos) || precoCentavos < 0 || precoCentavos > 10_000_000) {
    return falha("Preço inválido.");
  }
  const { loja, supabase } = await contextoDaAcao();
  const { error } = await supabase.from("itens").update({ preco_centavos: precoCentavos }).eq("id", itemId).eq("loja_id", loja.id);
  if (error) return erroDoBanco("alterarPreco", error);
  publicarMudanca(loja.slug);
  return { ok: true };
}

export async function alternarItemEsgotado(itemId: string, esgotado: boolean): Promise<Resultado> {
  return alternar("itens", "esgotado", itemId, esgotado);
}

export async function alternarItemVisivel(itemId: string, visivel: boolean): Promise<Resultado> {
  return alternar("itens", "visivel", itemId, visivel);
}

export async function alternarOpcaoEsgotada(opcaoId: string, esgotado: boolean): Promise<Resultado> {
  return alternar("opcoes", "esgotado", opcaoId, esgotado);
}

async function alternar(tabela: "itens" | "opcoes", campo: "esgotado" | "visivel", registroId: string, valor: boolean): Promise<Resultado> {
  if (!lerId(registroId) || typeof valor !== "boolean") return falha("Registro inválido.");
  const { loja, supabase } = await contextoDaAcao();
  const { error } = await supabase.from(tabela).update({ [campo]: valor }).eq("id", registroId).eq("loja_id", loja.id);
  if (error) return erroDoBanco(`alternar ${tabela}.${campo}`, error);
  publicarMudanca(loja.slug);
  return { ok: true };
}

export async function moverItem(itemId: string, direcao: -1 | 1): Promise<Resultado> {
  if (!lerId(itemId) || (direcao !== -1 && direcao !== 1)) return falha("Item inválido.");
  const { loja, supabase } = await contextoDaAcao();
  const { data: item } = await supabase.from("itens").select("categoria_id").eq("id", itemId).eq("loja_id", loja.id).maybeSingle();
  if (!item) return falha("Item não encontrado.");
  const { data, error } = await supabase
    .from("itens")
    .select("id, ordem")
    .eq("categoria_id", item.categoria_id)
    .eq("loja_id", loja.id)
    .order("ordem");
  if (error) return erroDoBanco("moverItem", error);
  const novaOrdem = trocar(data.map((i) => i.id as string), itemId, direcao);
  if (!novaOrdem) return { ok: true };
  const erro = await gravarOrdem(supabase, "itens", loja.id, novaOrdem);
  if (erro) return erroDoBanco("moverItem", erro);
  publicarMudanca(loja.slug);
  return { ok: true };
}

export async function excluirItem(itemId: string): Promise<Resultado> {
  if (!lerId(itemId)) return falha("Item inválido.");
  const { loja, supabase } = await contextoDaAcao();
  const { data: item } = await supabase.from("itens").select("foto_url").eq("id", itemId).eq("loja_id", loja.id).maybeSingle();
  const { error } = await supabase.from("itens").delete().eq("id", itemId).eq("loja_id", loja.id);
  if (error) return erroDoBanco("excluirItem", error);
  await apagarFotos(supabase, [item?.foto_url as string | null]);
  publicarMudanca(loja.slug);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Item completo (RF-24)
// ---------------------------------------------------------------------------

export async function salvarItem(entrada: unknown): Promise<ResultadoCom<{ id: string }>> {
  const dados = esquemaItem.safeParse(entrada);
  if (!dados.success) return falha(primeiroErro(dados.error));
  const { id: itemId, categoriaId, nome, descricao, precoCentavos, visivel, fotoUrl } = dados.data;
  const { loja, supabase } = await contextoDaAcao();

  if (fotoUrl && !caminhoDaFoto(fotoUrl)?.startsWith(`${loja.id}/`)) return falha("Foto inválida.");

  const campos = { categoria_id: categoriaId, nome, descricao, preco_centavos: precoCentavos, visivel, foto_url: fotoUrl };

  if (itemId === null) {
    const { data: ultimo } = await supabase
      .from("itens")
      .select("ordem")
      .eq("categoria_id", categoriaId)
      .eq("loja_id", loja.id)
      .order("ordem", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { data, error } = await supabase
      .from("itens")
      .insert({ ...campos, loja_id: loja.id, ordem: (ultimo?.ordem ?? 0) + 1 })
      .select("id")
      .single();
    if (error) return erroDoBanco("salvarItem (novo)", error);
    publicarMudanca(loja.slug);
    return { ok: true, dados: { id: data.id as string } };
  }

  const { data: anterior } = await supabase.from("itens").select("foto_url").eq("id", itemId).eq("loja_id", loja.id).maybeSingle();
  if (!anterior) return falha("Item não encontrado.");
  const { error } = await supabase.from("itens").update(campos).eq("id", itemId).eq("loja_id", loja.id);
  if (error) return erroDoBanco("salvarItem", error);
  if (anterior.foto_url && anterior.foto_url !== fotoUrl) await apagarFotos(supabase, [anterior.foto_url as string]);
  publicarMudanca(loja.slug);
  return { ok: true, dados: { id: itemId } };
}

/**
 * Grava os grupos de opções do item mantendo os ids existentes, para não
 * invalidar carrinhos abertos à toa. Remove o que saiu da lista.
 */
export async function salvarGrupos(itemId: string, entrada: unknown): Promise<Resultado> {
  const dados = esquemaGrupos.safeParse(entrada);
  if (!lerId(itemId) || !dados.success) return falha(dados.success ? "Item inválido." : primeiroErro(dados.error));
  const { loja, supabase } = await contextoDaAcao();

  const { data: existentes, error: erroLeitura } = await supabase
    .from("grupos_opcoes")
    .select("id, opcoes ( id )")
    .eq("item_id", itemId)
    .eq("loja_id", loja.id);
  if (erroLeitura) return erroDoBanco("salvarGrupos (ler)", erroLeitura);

  const opcoesExistentes = new Map(
    (existentes as unknown as { id: string; opcoes: { id: string }[] }[]).map((g) => [g.id, new Set(g.opcoes.map((o) => o.id))]),
  );
  const gruposMantidos = new Set<string>();

  for (const [i, grupo] of dados.data.entries()) {
    const camposGrupo = { nome: grupo.nome, minimo: grupo.minimo, maximo: grupo.maximo, ordem: i + 1 };
    let grupoId = grupo.id && opcoesExistentes.has(grupo.id) ? grupo.id : null;

    if (grupoId) {
      const { error } = await supabase.from("grupos_opcoes").update(camposGrupo).eq("id", grupoId).eq("loja_id", loja.id);
      if (error) return erroDoBanco("salvarGrupos (grupo)", error);
    } else {
      const { data, error } = await supabase
        .from("grupos_opcoes")
        .insert({ ...camposGrupo, loja_id: loja.id, item_id: itemId })
        .select("id")
        .single();
      if (error) return erroDoBanco("salvarGrupos (novo grupo)", error);
      grupoId = data.id as string;
    }
    gruposMantidos.add(grupoId);

    const opcoesDoGrupo = opcoesExistentes.get(grupoId) ?? new Set<string>();
    const opcoesMantidas: string[] = [];
    for (const [j, opcao] of grupo.opcoes.entries()) {
      const camposOpcao = { nome: opcao.nome, preco_extra_centavos: opcao.precoExtraCentavos, esgotado: opcao.esgotado, ordem: j + 1 };
      if (opcao.id && opcoesDoGrupo.has(opcao.id)) {
        const { error } = await supabase.from("opcoes").update(camposOpcao).eq("id", opcao.id).eq("loja_id", loja.id);
        if (error) return erroDoBanco("salvarGrupos (opção)", error);
        opcoesMantidas.push(opcao.id);
      } else {
        const { data, error } = await supabase
          .from("opcoes")
          .insert({ ...camposOpcao, loja_id: loja.id, grupo_id: grupoId })
          .select("id")
          .single();
        if (error) return erroDoBanco("salvarGrupos (nova opção)", error);
        opcoesMantidas.push(data.id as string);
      }
    }
    const removerOpcoes = [...opcoesDoGrupo].filter((o) => !opcoesMantidas.includes(o));
    if (removerOpcoes.length > 0) {
      const { error } = await supabase.from("opcoes").delete().in("id", removerOpcoes).eq("loja_id", loja.id);
      if (error) return erroDoBanco("salvarGrupos (remover opções)", error);
    }
  }

  const removerGrupos = [...opcoesExistentes.keys()].filter((g) => !gruposMantidos.has(g));
  if (removerGrupos.length > 0) {
    const { error } = await supabase.from("grupos_opcoes").delete().in("id", removerGrupos).eq("loja_id", loja.id);
    if (error) return erroDoBanco("salvarGrupos (remover grupos)", error);
  }

  publicarMudanca(loja.slug);
  return { ok: true };
}

// ---------------------------------------------------------------------------

/** Nova ordem dos ids depois de mover um deles uma posição; null se já está na ponta. */
function trocar(ids: string[], alvo: string, direcao: -1 | 1): string[] | null {
  const i = ids.indexOf(alvo);
  const j = i + direcao;
  if (i < 0 || j < 0 || j >= ids.length) return null;
  const nova = [...ids];
  [nova[i], nova[j]] = [nova[j], nova[i]];
  return nova;
}

type Cliente = Awaited<ReturnType<typeof contextoDaAcao>>["supabase"];

async function gravarOrdem(supabase: Cliente, tabela: "categorias" | "itens", lojaId: string, ids: string[]) {
  for (const [i, registroId] of ids.entries()) {
    const { error } = await supabase.from(tabela).update({ ordem: i + 1 }).eq("id", registroId).eq("loja_id", lojaId);
    if (error) return error;
  }
  return null;
}

async function apagarFotos(supabase: Cliente, urls: (string | null | undefined)[]) {
  const caminhos = urls.map((u) => (u ? caminhoDaFoto(u) : null)).filter((c): c is string => c !== null);
  if (caminhos.length === 0) return;
  const { error } = await supabase.storage.from("fotos").remove(caminhos);
  if (error) console.error("Falha ao apagar fotos", error); // não impede a ação: só sobra arquivo
}
