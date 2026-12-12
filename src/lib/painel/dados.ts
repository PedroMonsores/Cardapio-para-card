import "server-only";
import { criarClienteServidor } from "../supabase/servidor";
import type { Bairro, FaixaHorario, FormaPagamento, GrupoOpcoes, Item } from "../tipos";

// Leituras do painel com a sessão do dono: a RLS devolve também o que está oculto,
// e só da loja dele. Sem cache: o painel precisa do estado de agora.

export type ItemDoPainel = Item & { visivel: boolean };
export type CategoriaDoPainel = { id: string; nome: string; ordem: number; visivel: boolean; itens: ItemDoPainel[] };

export type ConfigDaLoja = {
  id: string;
  slug: string;
  nome: string;
  logo_url: string | null;
  whatsapp: string;
  horarios: FaixaHorario[];
  aberta_manual: boolean | null;
  pedido_minimo_centavos: number;
  formas_pagamento: FormaPagamento[];
  chave_pix: string | null;
  bairros: Bairro[];
};

const porOrdem = (a: { ordem: number }, b: { ordem: number }) => a.ordem - b.ordem;

function ordenarGrupos(grupos: GrupoOpcoes[]): GrupoOpcoes[] {
  return [...grupos].sort(porOrdem).map((g) => ({ ...g, opcoes: [...g.opcoes].sort(porOrdem) }));
}

export async function carregarCardapioDoPainel(lojaId: string): Promise<CategoriaDoPainel[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("categorias")
    .select(
      `id, nome, ordem, visivel,
       itens ( id, nome, descricao, preco_centavos, foto_url, esgotado, visivel, ordem,
         grupos_opcoes ( id, nome, minimo, maximo, ordem,
           opcoes ( id, nome, preco_extra_centavos, esgotado, ordem ) ) )`,
    )
    .eq("loja_id", lojaId);
  if (error) throw new Error(`Falha ao carregar o cardápio: ${error.message}`);

  return (data as unknown as CategoriaDoPainel[]).sort(porOrdem).map((c) => ({
    ...c,
    itens: [...c.itens].sort(porOrdem).map((i) => ({ ...i, grupos_opcoes: ordenarGrupos(i.grupos_opcoes) })),
  }));
}

export async function carregarItemDoPainel(lojaId: string, itemId: string) {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("itens")
    .select(
      `id, categoria_id, nome, descricao, preco_centavos, foto_url, esgotado, visivel, ordem,
       grupos_opcoes ( id, nome, minimo, maximo, ordem,
         opcoes ( id, nome, preco_extra_centavos, esgotado, ordem ) )`,
    )
    .eq("loja_id", lojaId)
    .eq("id", itemId)
    .maybeSingle();
  if (error) throw new Error(`Falha ao carregar o item: ${error.message}`);
  if (!data) return null;
  const item = data as unknown as ItemDoPainel & { categoria_id: string };
  return { ...item, grupos_opcoes: ordenarGrupos(item.grupos_opcoes) };
}

export async function carregarCategoriasResumo(lojaId: string) {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("categorias").select("id, nome, ordem").eq("loja_id", lojaId).order("ordem");
  if (error) throw new Error(`Falha ao carregar categorias: ${error.message}`);
  return data as { id: string; nome: string; ordem: number }[];
}

export async function carregarConfigDaLoja(lojaId: string): Promise<ConfigDaLoja> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("lojas")
    .select(
      `id, slug, nome, logo_url, whatsapp, horarios, aberta_manual, pedido_minimo_centavos,
       formas_pagamento, chave_pix, bairros ( id, nome, taxa_centavos )`,
    )
    .eq("id", lojaId)
    .single();
  if (error) throw new Error(`Falha ao carregar a loja: ${error.message}`);
  const loja = data as unknown as ConfigDaLoja;
  return { ...loja, bairros: [...loja.bairros].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")) };
}
