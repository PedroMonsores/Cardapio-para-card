// Estado do carrinho em funções puras: não sabe de WhatsApp, mesa ou cardápio.
// Reaproveitado na loja virtual (item 3 do plano).

import { precoUnitario, type OpcaoEscolhida } from "./precos";

export type LinhaCarrinho = {
  /** Id local da linha (o mesmo item com opções diferentes vira outra linha). */
  id: string;
  itemId: string;
  nome: string;
  precoBaseCentavos: number;
  opcoes: OpcaoEscolhida[];
  quantidade: number;
  observacao: string;
};

export type NovaLinha = Omit<LinhaCarrinho, "id">;

export const QUANTIDADE_MAXIMA = 99;

/** Duas linhas se juntam quando são o mesmo item, com as mesmas opções e a mesma observação. */
function assinatura(linha: Pick<LinhaCarrinho, "itemId" | "opcoes" | "observacao">): string {
  const opcoes = linha.opcoes.map((o) => o.opcaoId).sort().join(",");
  return `${linha.itemId}|${opcoes}|${linha.observacao.trim().toLowerCase()}`;
}

function limitar(quantidade: number): number {
  return Math.max(1, Math.min(QUANTIDADE_MAXIMA, Math.floor(quantidade)));
}

export function adicionar(
  linhas: LinhaCarrinho[],
  nova: NovaLinha,
  gerarId: () => string = () => crypto.randomUUID(),
): LinhaCarrinho[] {
  const chave = assinatura(nova);
  const existente = linhas.find((l) => assinatura(l) === chave);
  if (existente) {
    return linhas.map((l) =>
      l.id === existente.id ? { ...l, quantidade: limitar(l.quantidade + nova.quantidade) } : l,
    );
  }
  return [...linhas, { ...nova, quantidade: limitar(nova.quantidade), observacao: nova.observacao.trim(), id: gerarId() }];
}

/** Quantidade 0 ou menor remove a linha. */
export function alterarQuantidade(linhas: LinhaCarrinho[], id: string, quantidade: number): LinhaCarrinho[] {
  if (quantidade < 1) return remover(linhas, id);
  return linhas.map((l) => (l.id === id ? { ...l, quantidade: limitar(quantidade) } : l));
}

export function remover(linhas: LinhaCarrinho[], id: string): LinhaCarrinho[] {
  return linhas.filter((l) => l.id !== id);
}

// ---------------------------------------------------------------------------
// Conferência com o catálogo atual (RF-13)
// ---------------------------------------------------------------------------

/** O que o catálogo diz hoje sobre um item. null = não existe mais ou está oculto. */
export type ItemNoCatalogo = {
  nome: string;
  precoBaseCentavos: number;
  disponivel: boolean;
  opcoes: Map<string, { nome: string; precoExtraCentavos: number; disponivel: boolean }>;
};

export type Aviso =
  | { tipo: "removido"; nome: string; motivo: "esgotado" | "indisponivel" }
  | { tipo: "preco"; nome: string; antes: number; depois: number };

/**
 * Atualiza preços e remove o que não pode mais ser pedido.
 * Devolve as linhas conferidas e os avisos para mostrar ao cliente.
 */
export function conferir(
  linhas: LinhaCarrinho[],
  buscar: (itemId: string) => ItemNoCatalogo | null,
): { linhas: LinhaCarrinho[]; avisos: Aviso[] } {
  const avisos: Aviso[] = [];
  const conferidas: LinhaCarrinho[] = [];

  for (const linha of linhas) {
    const item = buscar(linha.itemId);
    if (!item) {
      avisos.push({ tipo: "removido", nome: linha.nome, motivo: "indisponivel" });
      continue;
    }

    const opcoesAtuais = linha.opcoes.map((o) => ({ escolhida: o, atual: item.opcoes.get(o.opcaoId) }));
    if (opcoesAtuais.some((o) => !o.atual)) {
      avisos.push({ tipo: "removido", nome: linha.nome, motivo: "indisponivel" });
      continue;
    }
    if (!item.disponivel || opcoesAtuais.some((o) => !o.atual!.disponivel)) {
      avisos.push({ tipo: "removido", nome: linha.nome, motivo: "esgotado" });
      continue;
    }

    const atualizada: LinhaCarrinho = {
      ...linha,
      nome: item.nome,
      precoBaseCentavos: item.precoBaseCentavos,
      opcoes: opcoesAtuais.map(({ escolhida, atual }) => ({
        ...escolhida,
        nome: atual!.nome,
        precoExtraCentavos: atual!.precoExtraCentavos,
      })),
    };

    const antes = precoUnitario(linha);
    const depois = precoUnitario(atualizada);
    if (antes !== depois) avisos.push({ tipo: "preco", nome: item.nome, antes, depois });

    conferidas.push(atualizada);
  }

  return { linhas: conferidas, avisos };
}

// ---------------------------------------------------------------------------
// Persistência
// ---------------------------------------------------------------------------

const VERSAO = 1;
/** Carrinho esquecido por mais de 24 h é descartado. */
export const VALIDADE_MS = 24 * 60 * 60 * 1000;

type Salvo = { versao: number; salvoEm: number; linhas: LinhaCarrinho[] };

export function serializar(linhas: LinhaCarrinho[], agora: number): string {
  const salvo: Salvo = { versao: VERSAO, salvoEm: agora, linhas };
  return JSON.stringify(salvo);
}

/** Lê o que foi salvo; qualquer coisa inválida, antiga ou vencida vira carrinho vazio. */
export function desserializar(texto: string | null, agora: number): LinhaCarrinho[] {
  if (!texto) return [];
  try {
    const salvo = JSON.parse(texto) as Partial<Salvo>;
    if (salvo.versao !== VERSAO || typeof salvo.salvoEm !== "number") return [];
    if (agora - salvo.salvoEm > VALIDADE_MS) return [];
    if (!Array.isArray(salvo.linhas)) return [];
    return salvo.linhas.filter(linhaValida);
  } catch {
    return [];
  }
}

function linhaValida(l: unknown): l is LinhaCarrinho {
  if (typeof l !== "object" || l === null) return false;
  const linha = l as Record<string, unknown>;
  return (
    typeof linha.id === "string" &&
    typeof linha.itemId === "string" &&
    typeof linha.nome === "string" &&
    Number.isInteger(linha.precoBaseCentavos) &&
    Number.isInteger(linha.quantidade) &&
    (linha.quantidade as number) >= 1 &&
    typeof linha.observacao === "string" &&
    Array.isArray(linha.opcoes)
  );
}
