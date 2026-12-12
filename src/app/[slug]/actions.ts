"use server";

import { headers } from "next/headers";
import { carregarCardapio } from "@/lib/cardapio";
import { calcularPedido } from "@/lib/pedido/calcular";
import { lerEntrada } from "@/lib/pedido/entrada";
import { hashDoIp, ipDaRequisicao, LIMITE_PEDIDOS } from "@/lib/pedido/limite";
import { linkWhatsApp, montarMensagem } from "@/lib/pedido/mensagem";
import { pixCopiaECola } from "@/lib/pedido/pix";
import type { ItemAtual, PedidoCalculado } from "@/lib/pedido/tipos";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClientePublico } from "@/lib/supabase/publico";
import { supabaseConfigurado } from "@/lib/supabase/config";

export type RespostaPedido =
  | { ok: true; numero: number | null; link: string; pix: string | null }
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

  const cabecalhos = await headers();
  let numero: number | null = null;
  if (supabaseConfigurado()) {
    try {
      const ip = ipDaRequisicao(cabecalhos);
      const sal = process.env.SUPABASE_SECRET_KEY ?? "";
      const ipHash = ip && sal ? hashDoIp(ip, sal) : null;

      if (ipHash && (await pedidosRecentes(cardapio.loja.id, ipHash)) >= LIMITE_PEDIDOS.quantidade) {
        return {
          ok: false,
          tipo: "invalido",
          mensagem: "Muitos pedidos seguidos deste aparelho. Aguarde alguns minutos ou fale com a loja pelo WhatsApp.",
        };
      }

      numero = await gravarPedido(cardapio.loja.id, resultado.pedido, { ipHash, duracaoSegundos: entrada.duracaoSegundos });
    } catch (erro) {
      console.error("Falha ao gravar pedido", { slug, erro });
      return { ok: false, tipo: "invalido", mensagem: "Não foi possível registrar o pedido. Tente de novo." };
    }
  }
  // Sem Supabase (demo local), o pedido não é gravado e a mensagem sai como demonstração.

  const { loja } = cardapio;
  const origem = cabecalhos.get("origin") ?? `https://${cabecalhos.get("host")}`;
  const linkConferencia = numero === null ? null : `${origem}/painel/pedidos/${numero}`;
  const mensagem = montarMensagem(resultado.pedido, loja, numero, linkConferencia);

  // Pix copia e cola com o valor exato do pedido (Fase 6).
  const pix =
    resultado.pedido.pagamento === "pix" && loja.chave_pix
      ? pixCopiaECola({
          chave: loja.chave_pix,
          nome: loja.nome,
          cidade: loja.cidade,
          valorCentavos: resultado.pedido.totalCentavos,
          identificador: numero === null ? undefined : `PED${numero}`,
        })
      : null;

  return { ok: true, numero, link: linkWhatsApp(loja.whatsapp, mensagem), pix };
}

async function pedidosRecentes(lojaId: string, ipHash: string): Promise<number> {
  const desde = new Date(Date.now() - LIMITE_PEDIDOS.minutos * 60_000).toISOString();
  const { count, error } = await criarClienteAdmin()
    .from("pedidos")
    .select("id", { count: "exact", head: true })
    .eq("loja_id", lojaId)
    .eq("ip_hash", ipHash)
    .gte("criado_em", desde);
  if (error) throw error;
  return count ?? 0;
}

async function gravarPedido(
  lojaId: string,
  pedido: PedidoCalculado,
  extras: { ipHash: string | null; duracaoSegundos: number | null },
): Promise<number> {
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
      ip_hash: extras.ipHash,
      duracao_segundos: extras.duracaoSegundos,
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

/** Conta uma visita por sessão do navegador (métrica de conversão do piloto). */
export async function registrarVisita(slug: string): Promise<void> {
  if (typeof slug !== "string" || slug.length > 40 || !supabaseConfigurado()) return;
  const { error } = await criarClientePublico().rpc("registrar_visita", { p_slug: slug });
  if (error) console.error("registrar_visita", error);
}
