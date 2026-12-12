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
  cidade: string;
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
       formas_pagamento, chave_pix, cidade, bairros ( id, nome, taxa_centavos )`,
    )
    .eq("id", lojaId)
    .single();
  if (error) throw new Error(`Falha ao carregar a loja: ${error.message}`);
  const loja = data as unknown as ConfigDaLoja;
  return { ...loja, bairros: [...loja.bairros].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")) };
}

/** Pedidos e visitas desde o primeiro dia da janela (fuso de Maceió), para as métricas do piloto. */
export async function carregarDadosDeMetricas(lojaId: string, desdeDia: string) {
  const supabase = await criarClienteServidor();
  const [pedidos, visitas] = await Promise.all([
    supabase
      .from("pedidos")
      .select("criado_em, total_centavos, duracao_segundos")
      .eq("loja_id", lojaId)
      .gte("criado_em", `${desdeDia}T00:00:00-03:00`),
    supabase.from("visitas_diarias").select("dia, visitas").eq("loja_id", lojaId).gte("dia", desdeDia),
  ]);
  if (pedidos.error) throw new Error(`Falha ao carregar pedidos: ${pedidos.error.message}`);
  if (visitas.error) throw new Error(`Falha ao carregar visitas: ${visitas.error.message}`);
  return {
    pedidos: pedidos.data as { criado_em: string; total_centavos: number; duracao_segundos: number | null }[],
    visitas: visitas.data as { dia: string; visitas: number }[],
  };
}

export type PedidoDoPainel = {
  id: string;
  numero: number;
  criado_em: string;
  tipo: "entrega" | "retirada" | "mesa";
  mesa: string | null;
  cliente_nome: string;
  endereco: { rua: string; numero: string; complemento: string; referencia: string } | null;
  bairro_nome: string | null;
  pagamento: "pix" | "dinheiro" | "cartao";
  troco_para_centavos: number | null;
  subtotal_centavos: number;
  taxa_centavos: number;
  total_centavos: number;
  anonimizado_em: string | null;
  itens: {
    nome: string;
    quantidade: number;
    total_centavos: number;
    observacao: string;
    opcoes: { grupo: string; nome: string; preco_extra_centavos: number }[];
  }[];
};

const CAMPOS_PEDIDO = `id, numero, criado_em, tipo, mesa, cliente_nome, endereco, bairro_nome, pagamento,
  troco_para_centavos, subtotal_centavos, taxa_centavos, total_centavos, anonimizado_em, itens`;

/** Pedidos de um dia (AAAA-MM-DD, fuso de Maceió), do mais novo para o mais antigo. */
export async function carregarPedidosDoDia(lojaId: string, dia: string): Promise<PedidoDoPainel[]> {
  const supabase = await criarClienteServidor();
  const inicio = new Date(`${dia}T00:00:00-03:00`);
  const fim = new Date(inicio.getTime() + 24 * 60 * 60 * 1000);
  const { data, error } = await supabase
    .from("pedidos")
    .select(CAMPOS_PEDIDO)
    .eq("loja_id", lojaId)
    .gte("criado_em", inicio.toISOString())
    .lt("criado_em", fim.toISOString())
    .order("numero", { ascending: false })
    .limit(500);
  if (error) throw new Error(`Falha ao carregar pedidos: ${error.message}`);
  return data as unknown as PedidoDoPainel[];
}

export async function carregarPedido(lojaId: string, numero: number): Promise<PedidoDoPainel | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("pedidos").select(CAMPOS_PEDIDO).eq("loja_id", lojaId).eq("numero", numero).maybeSingle();
  if (error) throw new Error(`Falha ao carregar o pedido: ${error.message}`);
  return data as unknown as PedidoDoPainel | null;
}
