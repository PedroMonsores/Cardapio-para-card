import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { criarClientePublico } from "./supabase/publico";
import { supabaseConfigurado } from "./supabase/config";
import { CARDAPIO_EXEMPLO } from "./cardapio-exemplo";
import type { Cardapio, Categoria } from "./tipos";

/** Tag de cache do cardápio de uma loja. O painel chama updateTag com ela ao salvar. */
export function tagDaLoja(slug: string) {
  return `loja:${slug}`;
}

const CAMPOS = `
  id, slug, nome, logo_url, whatsapp, horarios, aberta_manual,
  pedido_minimo_centavos, formas_pagamento, chave_pix, cidade,
  categorias (
    id, nome, ordem,
    itens (
      id, nome, descricao, preco_centavos, foto_url, esgotado, ordem,
      grupos_opcoes (
        id, nome, minimo, maximo, ordem,
        opcoes ( id, nome, preco_extra_centavos, esgotado, ordem )
      )
    )
  ),
  bairros ( id, nome, taxa_centavos )
`;

const porOrdem = (a: { ordem: number }, b: { ordem: number }) => a.ordem - b.ordem;

function ordenar(categorias: Categoria[]): Categoria[] {
  return [...categorias].sort(porOrdem).map((categoria) => ({
    ...categoria,
    itens: [...categoria.itens].sort(porOrdem).map((item) => ({
      ...item,
      grupos_opcoes: [...item.grupos_opcoes].sort(porOrdem).map((grupo) => ({
        ...grupo,
        opcoes: [...grupo.opcoes].sort(porOrdem),
      })),
    })),
  }));
}

/**
 * Cardápio público de uma loja ativa, ou null se não existir. Em cache, para a página.
 * O painel invalida a tag da loja ao salvar (Fase 4); até lá, o cache dura poucos minutos
 * para edições feitas direto no Supabase aparecerem logo.
 */
export async function buscarCardapio(slug: string): Promise<Cardapio | null> {
  "use cache";
  cacheTag(tagDaLoja(slug));
  cacheLife("minutes");
  return carregarCardapio(slug);
}

/**
 * Mesmo cardápio, sem cache: usado no checkout, que precisa dos preços e esgotados de agora.
 * A RLS já esconde categorias e itens ocultos para quem não é membro.
 */
export async function carregarCardapio(slug: string): Promise<Cardapio | null> {
  if (!supabaseConfigurado()) return slug === CARDAPIO_EXEMPLO.loja.slug ? CARDAPIO_EXEMPLO : null;

  const { data, error } = await criarClientePublico()
    .from("lojas")
    .select(CAMPOS)
    .eq("slug", slug)
    .eq("ativa", true)
    .maybeSingle();

  if (error) throw new Error(`Falha ao buscar o cardápio de "${slug}": ${error.message}`);
  if (!data) return null;

  const { categorias, bairros, ...loja } = data as unknown as Cardapio["loja"] & {
    categorias: Categoria[];
    bairros: Cardapio["bairros"];
  };

  return {
    loja,
    categorias: ordenar(categorias),
    bairros: [...bairros].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
  };
}

/** Slugs prerenderizados no build. Com Cache Components, a lista não pode ser vazia. */
export async function listarSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");

  if (!supabaseConfigurado()) return ["demo"];

  const { data, error } = await criarClientePublico()
    .from("lojas")
    .select("slug")
    .eq("ativa", true)
    .limit(100);

  if (error || !data || data.length === 0) return ["demo"];
  return data.map((loja) => loja.slug as string);
}
