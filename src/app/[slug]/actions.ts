"use server";

import { carregarCardapio } from "@/lib/cardapio";
import { calcularPedido } from "@/lib/pedido/calcular";
import { lerEntrada } from "@/lib/pedido/entrada";
import { linkWhatsApp, montarMensagem } from "@/lib/pedido/mensagem";
import type { ItemAtual, PedidoCalculado } from "@/lib/pedido/tipos";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { supabaseConfigurado } from "@/lib/supabase/config";

export type RespostaPedido =
  | { ok: true; numero: number | null; link: string }
  | { ok: false; tipo: "invalido"; mensagem: string }
  | { ok: false; tipo: "carrinho"; mensagem: string; itens: Record<string, ItemAtual> };

/**
 * Recalcula o pedido com o cardápio de agora, grava no banco (gera o número)
 * e devolve o link do WhatsApp com a mensagem pronta (RF-19, RF-20).
 */
export async function enviarPedido(slug: string, entradaBruta: unknown): Promise<RespostaPedido> {
  const entrada = lerEntrada(entradaBruta);
  if (typeof slug !== "string" || !entrada) {
    return { ok: false, tipo: "invalido", mensagem: "Não foi possível ler o pedido. Recarregue a página." };
  }

  const cardapio = await carregarCardapio(slug);
  if (!cardapio) return { ok: false, tipo: "invalido", mensagem: "Loja não encontrada." };

  const resultado = calcularPedido(cardapio, entrada, new Date());
  if (!resultado.ok) return resultado;

  let numero: number | null = null;
  if (supabaseConfigurado()) {
    try {
      numero = await gravarPedido(cardapio.loja.id, resultado.pedido);
    } catch (erro) {
      console.error("Falha ao gravar pedido", { slug, erro });
      return { ok: false, tipo: "invalido", mensagem: "Não foi possível registrar o pedido. Tente de novo." };
    }
  }
  // Sem Supabase (demo local), o pedido não é gravado e a mensagem sai como demonstração.

  const mensagem = montarMensagem(resultado.pedido, cardapio.loja, numero);
  return { ok: true, numero, link: linkWhatsApp(cardapio.loja.whatsapp, mensagem) };
}

async function gravarPedido(lojaId: string, pedido: PedidoCalculado): Promise<number> {
  const { data, error } = await criarClienteAdmin()
    .from("pedidos")
    .insert({
      loja_id: lojaId,
      tipo: pedido.tipo,
      mesa: pedido.mesa,
      cliente_nome: pedido.cliente,
      endereco: pedido.endereco,
      bairro_nome: pedido.bairroNome,
      pagamento: pedido.pagamento,
      troco_para_centavos: pedido.trocoParaCentavos,
      subtotal_centavos: pedido.subtotalCentavos,
      taxa_centavos: pedido.taxaCentavos,
      total_centavos: pedido.totalCentavos,
      // Cópia do pedido como foi feito; não muda quando o cardápio mudar.
      itens: pedido.linhas.map((l) => ({
        item_id: l.itemId,
        nome: l.nome,
        quantidade: l.quantidade,
        preco_unitario_centavos: l.precoUnitarioCentavos,
        total_centavos: l.totalCentavos,
        opcoes: l.opcoes.map((o) => ({ grupo: o.grupo, nome: o.nome, preco_extra_centavos: o.precoExtraCentavos })),
        observacao: l.observacao,
      })),
    })
    .select("numero")
    .single();

  if (error) throw error;
  return data.numero as number;
}
