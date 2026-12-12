import type { FormaPagamento } from "../tipos";

export type TipoPedido = "entrega" | "retirada" | "mesa";

/** O que o navegador envia. Só ids e quantidades: os preços vêm do banco. */
export type EntradaPedido = {
  tipo: TipoPedido;
  mesa: string | null;
  cliente: string;
  endereco: {
    rua: string;
    numero: string;
    complemento: string;
    referencia: string;
    bairroId: string;
  } | null;
  pagamento: FormaPagamento;
  /** Só para dinheiro; null = não precisa de troco. */
  trocoParaCentavos: number | null;
  linhas: { itemId: string; opcaoIds: string[]; quantidade: number; observacao: string }[];
  /** Total que o cliente viu no resumo. Se o servidor calcular outro, o pedido volta. */
  totalEsperadoCentavos: number;
  /** Segundos desde que o cliente abriu o cardápio nesta sessão (métrica do piloto). */
  duracaoSegundos: number | null;
};

export type OpcaoDoPedido = {
  grupo: string;
  nome: string;
  precoExtraCentavos: number;
  /** Grupo de escolha única obrigatória (ex.: Tamanho): sai como "Tamanho: 500 ml". */
  escolhaUnica: boolean;
};

export type LinhaDoPedido = {
  itemId: string;
  nome: string;
  quantidade: number;
  precoUnitarioCentavos: number;
  totalCentavos: number;
  opcoes: OpcaoDoPedido[];
  observacao: string;
};

export type PedidoCalculado = {
  tipo: TipoPedido;
  mesa: string | null;
  cliente: string;
  endereco: { rua: string; numero: string; complemento: string; referencia: string } | null;
  bairroNome: string | null;
  pagamento: FormaPagamento;
  trocoParaCentavos: number | null;
  linhas: LinhaDoPedido[];
  subtotalCentavos: number;
  taxaCentavos: number;
  totalCentavos: number;
};

/** Estado atual de um item do carrinho, para o navegador corrigir o carrinho (formato serializável). */
export type ItemAtual = {
  nome: string;
  precoBaseCentavos: number;
  disponivel: boolean;
  opcoes: [string, { nome: string; precoExtraCentavos: number; disponivel: boolean }][];
} | null;

export type ResultadoCalculo =
  | { ok: true; pedido: PedidoCalculado }
  /** Dados do formulário inválidos ou loja fechada: mostrar a mensagem. */
  | { ok: false; tipo: "invalido"; mensagem: string }
  /** Carrinho desatualizado (preço mudou, item esgotou): o navegador confere e avisa. */
  | { ok: false; tipo: "carrinho"; mensagem: string; itens: Record<string, ItemAtual> };
