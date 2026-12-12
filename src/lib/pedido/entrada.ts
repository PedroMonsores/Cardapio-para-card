// Valida o formato do que chega do navegador antes de qualquer regra de negócio.
// Uma Server Action pode ser chamada por qualquer um, com qualquer corpo.

import type { FormaPagamento } from "../tipos";
import { LIMITES } from "./calcular";
import type { EntradaPedido, TipoPedido } from "./tipos";

const TIPOS: TipoPedido[] = ["entrega", "retirada", "mesa"];
const PAGAMENTOS: FormaPagamento[] = ["pix", "dinheiro", "cartao"];

const texto = (valor: unknown, max: number): string | null =>
  typeof valor === "string" && valor.length <= max * 2 ? valor : null;
const inteiro = (valor: unknown): number | null =>
  typeof valor === "number" && Number.isSafeInteger(valor) ? valor : null;

export function lerEntrada(bruto: unknown): EntradaPedido | null {
  if (typeof bruto !== "object" || bruto === null) return null;
  const e = bruto as Record<string, unknown>;

  const tipo = TIPOS.find((t) => t === e.tipo);
  const pagamento = PAGAMENTOS.find((p) => p === e.pagamento);
  const cliente = texto(e.cliente, LIMITES.cliente);
  const total = inteiro(e.totalEsperadoCentavos);
  if (!tipo || !pagamento || cliente === null || total === null) return null;

  const mesa = e.mesa === null || e.mesa === undefined ? null : texto(e.mesa, LIMITES.mesa);
  if (mesa === null && e.mesa != null) return null;

  const troco = e.trocoParaCentavos === null || e.trocoParaCentavos === undefined ? null : inteiro(e.trocoParaCentavos);
  if (troco === null && e.trocoParaCentavos != null) return null;

  let endereco: EntradaPedido["endereco"] = null;
  if (e.endereco != null) {
    if (typeof e.endereco !== "object") return null;
    const d = e.endereco as Record<string, unknown>;
    const campos = {
      rua: texto(d.rua, LIMITES.rua),
      numero: texto(d.numero, LIMITES.numero),
      complemento: texto(d.complemento ?? "", LIMITES.complemento),
      referencia: texto(d.referencia ?? "", LIMITES.referencia),
      bairroId: texto(d.bairroId, 64),
    };
    if (Object.values(campos).some((v) => v === null)) return null;
    endereco = campos as NonNullable<EntradaPedido["endereco"]>;
  }

  if (!Array.isArray(e.linhas) || e.linhas.length > LIMITES.linhas) return null;
  const linhas: EntradaPedido["linhas"] = [];
  for (const bruta of e.linhas) {
    if (typeof bruta !== "object" || bruta === null) return null;
    const l = bruta as Record<string, unknown>;
    const itemId = texto(l.itemId, 64);
    const quantidade = inteiro(l.quantidade);
    const observacao = texto(l.observacao ?? "", LIMITES.observacao);
    if (itemId === null || quantidade === null || observacao === null) return null;
    if (!Array.isArray(l.opcaoIds) || l.opcaoIds.length > 30 || !l.opcaoIds.every((id) => typeof id === "string" && id.length <= 64)) {
      return null;
    }
    linhas.push({ itemId, quantidade, observacao, opcaoIds: l.opcaoIds as string[] });
  }

  // Métrica opcional: valor estranho vira null em vez de recusar o pedido.
  const duracao = inteiro(e.duracaoSegundos);
  const duracaoSegundos = duracao !== null && duracao >= 0 && duracao <= 86400 ? duracao : null;

  return { tipo, mesa, cliente, endereco, pagamento, trocoParaCentavos: troco, linhas, totalEsperadoCentavos: total, duracaoSegundos };
}
