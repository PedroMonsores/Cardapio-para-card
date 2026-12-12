// Mensagem do WhatsApp no formato do PRD. O atendente deve conseguir
// repassar o pedido para a cozinha lendo só a mensagem.

import { formatarReais } from "../dinheiro";
import type { PedidoCalculado } from "./tipos";

export function montarMensagem(
  pedido: PedidoCalculado,
  loja: { nome: string; chave_pix: string | null },
  numero: number | null,
  /** Link do pedido no painel, para a loja conferir se a mensagem foi alterada. */
  linkConferencia: string | null = null,
): string {
  const linhas: string[] = [];
  const titulo = numero === null ? "Pedido (demonstração)" : `Pedido #${String(numero).padStart(4, "0")}`;
  linhas.push(`*${titulo} – ${loja.nome}*`);
  linhas.push(
    pedido.tipo === "entrega" ? "Entrega" : pedido.tipo === "retirada" ? "Retirada no balcão" : `Mesa ${pedido.mesa}`,
  );

  linhas.push("", "*Itens*");
  for (const item of pedido.linhas) {
    linhas.push(`${item.quantidade}x ${item.nome} – ${formatarReais(item.totalCentavos)}`);
    for (const opcao of item.opcoes.filter((o) => o.escolhaUnica)) {
      linhas.push(`   ${opcao.grupo}: ${opcao.nome}`);
    }
    const adicionais = item.opcoes.filter((o) => !o.escolhaUnica);
    if (adicionais.length > 0) linhas.push(`   ${adicionais.map((o) => `+ ${o.nome}`).join(", ")}`);
    if (item.observacao) linhas.push(`   Obs.: ${item.observacao}`);
  }

  linhas.push("");
  if (pedido.tipo === "entrega") {
    linhas.push(`Subtotal: ${formatarReais(pedido.subtotalCentavos)}`);
    linhas.push(`Entrega (${pedido.bairroNome}): ${formatarReais(pedido.taxaCentavos)}`);
  }
  linhas.push(`*Total: ${formatarReais(pedido.totalCentavos)}*`);

  linhas.push("", `*Cliente:* ${pedido.cliente}`);
  if (pedido.endereco) {
    const { rua, numero: num, complemento, referencia } = pedido.endereco;
    linhas.push(`*Endereço:* ${[rua, num, complemento].filter(Boolean).join(", ")} – ${pedido.bairroNome}`);
    if (referencia) linhas.push(`Referência: ${referencia}`);
  }
  linhas.push(`*Pagamento:* ${descreverPagamento(pedido)}`);
  if (pedido.pagamento === "pix" && loja.chave_pix) linhas.push(`Chave Pix: ${loja.chave_pix}`);
  if (linkConferencia) linhas.push("", `Para a loja conferir: ${linkConferencia}`);

  return linhas.join("\n");
}

function descreverPagamento(pedido: PedidoCalculado): string {
  switch (pedido.pagamento) {
    case "pix":
      return "Pix";
    case "cartao":
      return pedido.tipo === "entrega" ? "Cartão na entrega" : "Cartão";
    case "dinheiro":
      return pedido.trocoParaCentavos === null
        ? "Dinheiro, sem troco"
        : `Dinheiro, troco para ${formatarReais(pedido.trocoParaCentavos)}`;
  }
}

/** Link que abre a conversa com a loja já com o texto (app no celular, WhatsApp Web no computador). */
export function linkWhatsApp(numeroLoja: string, mensagem: string): string {
  return `https://wa.me/${numeroLoja.replace(/\D/g, "")}?text=${encodeURIComponent(mensagem)}`;
}
