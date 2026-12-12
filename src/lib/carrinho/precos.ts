// Cálculo de preços, sem dependências de React, banco ou WhatsApp.
// O mesmo código roda no navegador (exibição) e no servidor (valor oficial, Fase 3).
// Valores sempre em centavos.

export type OpcaoEscolhida = {
  grupoId: string;
  grupoNome: string;
  opcaoId: string;
  nome: string;
  precoExtraCentavos: number;
};

export type LinhaPrecificavel = {
  precoBaseCentavos: number;
  opcoes: OpcaoEscolhida[];
  quantidade: number;
};

/** Preço de uma unidade: base + extras das opções escolhidas. */
export function precoUnitario(linha: Pick<LinhaPrecificavel, "precoBaseCentavos" | "opcoes">): number {
  return linha.opcoes.reduce((total, opcao) => total + opcao.precoExtraCentavos, linha.precoBaseCentavos);
}

/** Preço da linha: unidade × quantidade. */
export function precoLinha(linha: LinhaPrecificavel): number {
  return precoUnitario(linha) * linha.quantidade;
}

export function subtotal(linhas: LinhaPrecificavel[]): number {
  return linhas.reduce((total, linha) => total + precoLinha(linha), 0);
}

export function quantidadeTotal(linhas: Pick<LinhaPrecificavel, "quantidade">[]): number {
  return linhas.reduce((total, linha) => total + linha.quantidade, 0);
}

// ---------------------------------------------------------------------------
// Grupos de opções (tamanho, complementos, adicionais)
// ---------------------------------------------------------------------------

export type GrupoParaValidar = {
  id: string;
  nome: string;
  minimo: number;
  maximo: number;
  opcoes: { id: string; preco_extra_centavos: number; esgotado: boolean }[];
};

/** Mensagens de erro por grupo; objeto vazio quando a seleção é válida. */
export function validarSelecao(
  grupos: GrupoParaValidar[],
  selecionadas: Record<string, string[]>,
): Record<string, string> {
  const erros: Record<string, string> = {};
  for (const grupo of grupos) {
    const ids = selecionadas[grupo.id] ?? [];
    const validas = ids.filter((id) => grupo.opcoes.some((o) => o.id === id && !o.esgotado));
    if (validas.length < grupo.minimo) {
      erros[grupo.id] =
        grupo.minimo === 1 && grupo.maximo === 1
          ? `Escolha ${artigo(grupo.nome)} ${grupo.nome.toLowerCase()}.`
          : `Escolha pelo menos ${grupo.minimo}.`;
    } else if (validas.length > grupo.maximo) {
      erros[grupo.id] = `Escolha no máximo ${grupo.maximo}.`;
    }
  }
  return erros;
}

function artigo(nome: string) {
  // "o tamanho", "o ponto da carne", "a cobertura"
  return /a$/i.test(nome.split(" ")[0]) ? "a" : "o";
}

/**
 * Menor preço possível de um item: base + as opções mais baratas
 * dos grupos obrigatórios. Usado no "a partir de".
 */
export function precoMinimo(precoBaseCentavos: number, grupos: GrupoParaValidar[]): number {
  let total = precoBaseCentavos;
  for (const grupo of grupos) {
    if (grupo.minimo === 0) continue;
    const precos = grupo.opcoes
      .filter((o) => !o.esgotado)
      .map((o) => o.preco_extra_centavos)
      .sort((a, b) => a - b);
    total += precos.slice(0, grupo.minimo).reduce((s, p) => s + p, 0);
  }
  return total;
}

/** O item só pode ser pedido se todo grupo obrigatório tiver opções disponíveis suficientes. */
export function gruposAtendiveis(grupos: GrupoParaValidar[]): boolean {
  return grupos.every((g) => g.opcoes.filter((o) => !o.esgotado).length >= g.minimo);
}
