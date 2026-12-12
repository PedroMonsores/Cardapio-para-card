// Recalcula o pedido a partir do cardápio atual (RF-19). Roda no servidor.
// Nunca confia em preço vindo do navegador: só em ids e quantidades.

import { gruposAtendiveis, precoUnitario, validarSelecao } from "../carrinho/precos";
import { statusDaLoja } from "../horario";
import type { Cardapio, Item } from "../tipos";
import type { EntradaPedido, ItemAtual, LinhaDoPedido, ResultadoCalculo } from "./tipos";

export const LIMITES = {
  cliente: 60,
  rua: 100,
  numero: 10,
  complemento: 60,
  referencia: 100,
  observacao: 140,
  mesa: 10,
  linhas: 50,
  quantidade: 99,
} as const;

const invalido = (mensagem: string): ResultadoCalculo => ({ ok: false, tipo: "invalido", mensagem });

export function calcularPedido(cardapio: Cardapio, entrada: EntradaPedido, agora: Date): ResultadoCalculo {
  const { loja } = cardapio;

  const status = statusDaLoja(loja, agora);
  if (!status.aberta) {
    return invalido(status.abreEm ? `A loja está fechada. Abre ${status.abreEm}.` : "A loja está fechada no momento.");
  }

  // Dados do cliente
  const cliente = entrada.cliente.trim();
  if (cliente.length < 2 || cliente.length > LIMITES.cliente) return invalido("Informe seu nome.");
  if (!loja.formas_pagamento.includes(entrada.pagamento)) return invalido("Escolha uma forma de pagamento aceita pela loja.");
  if (entrada.linhas.length === 0) return invalido("Seu carrinho está vazio.");
  if (entrada.linhas.length > LIMITES.linhas) return invalido("Pedido grande demais. Fale com a loja pelo WhatsApp.");

  let mesa: string | null = null;
  let endereco: NonNullable<ReturnType<typeof limparEndereco>> | null = null;
  let bairroNome: string | null = null;
  let taxaCentavos = 0;

  if (entrada.tipo === "mesa") {
    mesa = (entrada.mesa ?? "").trim();
    if (!/^[\p{L}\p{N} -]{1,10}$/u.test(mesa)) return invalido("Mesa inválida. Escaneie o QR code da mesa de novo.");
  } else if (entrada.tipo === "entrega") {
    if (!entrada.endereco) return invalido("Informe o endereço de entrega.");
    const bairro = cardapio.bairros.find((b) => b.id === entrada.endereco!.bairroId);
    if (!bairro) return invalido("Escolha um bairro da lista.");
    endereco = limparEndereco(entrada.endereco);
    if (!endereco) return invalido("Informe a rua e o número.");
    bairroNome = bairro.nome;
    taxaCentavos = bairro.taxa_centavos;
  } else if (entrada.tipo !== "retirada") {
    return invalido("Tipo de pedido inválido.");
  }

  // Itens, com preços do banco
  const itens = new Map<string, Item>(cardapio.categorias.flatMap((c) => c.itens.map((i) => [i.id, i] as const)));
  const linhas: LinhaDoPedido[] = [];
  const desatualizados: Record<string, ItemAtual> = {};

  for (const entradaLinha of entrada.linhas) {
    if (!Number.isInteger(entradaLinha.quantidade) || entradaLinha.quantidade < 1 || entradaLinha.quantidade > LIMITES.quantidade) {
      return invalido("Quantidade inválida.");
    }
    const item = itens.get(entradaLinha.itemId);
    if (!item || item.esgotado || !gruposAtendiveis(item.grupos_opcoes)) {
      desatualizados[entradaLinha.itemId] = estadoAtual(item);
      continue;
    }

    const selecionadas: Record<string, string[]> = {};
    const opcoes: LinhaDoPedido["opcoes"] = [];
    let opcaoProblematica = false;
    for (const opcaoId of new Set(entradaLinha.opcaoIds)) {
      const grupo = item.grupos_opcoes.find((g) => g.opcoes.some((o) => o.id === opcaoId));
      const opcao = grupo?.opcoes.find((o) => o.id === opcaoId);
      if (!grupo || !opcao || opcao.esgotado) {
        opcaoProblematica = true;
        break;
      }
      (selecionadas[grupo.id] ??= []).push(opcaoId);
      opcoes.push({
        grupo: grupo.nome,
        nome: opcao.nome,
        precoExtraCentavos: opcao.preco_extra_centavos,
        escolhaUnica: grupo.minimo === 1 && grupo.maximo === 1,
      });
    }
    if (opcaoProblematica) {
      desatualizados[entradaLinha.itemId] = estadoAtual(item);
      continue;
    }
    if (Object.keys(validarSelecao(item.grupos_opcoes, selecionadas)).length > 0) {
      return invalido(`Revise as opções de ${item.nome}.`);
    }

    // Ordem das opções segue a ordem dos grupos no cardápio.
    const ordemGrupo = new Map(item.grupos_opcoes.map((g, i) => [g.nome, i]));
    opcoes.sort((a, b) => (ordemGrupo.get(a.grupo) ?? 0) - (ordemGrupo.get(b.grupo) ?? 0));

    const unitario = precoUnitario({
      precoBaseCentavos: item.preco_centavos,
      opcoes: opcoes.map((o) => ({ grupoId: "", grupoNome: o.grupo, opcaoId: "", nome: o.nome, precoExtraCentavos: o.precoExtraCentavos })),
    });
    linhas.push({
      itemId: item.id,
      nome: item.nome,
      quantidade: entradaLinha.quantidade,
      precoUnitarioCentavos: unitario,
      totalCentavos: unitario * entradaLinha.quantidade,
      opcoes,
      observacao: entradaLinha.observacao.trim().slice(0, LIMITES.observacao),
    });
  }

  if (Object.keys(desatualizados).length > 0) {
    return { ok: false, tipo: "carrinho", mensagem: "Alguns itens mudaram. Confira o carrinho.", itens: desatualizados };
  }

  const subtotalCentavos = linhas.reduce((s, l) => s + l.totalCentavos, 0);
  const totalCentavos = subtotalCentavos + taxaCentavos;

  // O cliente viu outro total: o cardápio da página estava desatualizado.
  if (totalCentavos !== entrada.totalEsperadoCentavos) {
    return {
      ok: false,
      tipo: "carrinho",
      mensagem: "Os preços foram atualizados. Confira o novo total.",
      itens: Object.fromEntries(entrada.linhas.map((l) => [l.itemId, estadoAtual(itens.get(l.itemId))])),
    };
  }

  if (subtotalCentavos < loja.pedido_minimo_centavos) {
    return invalido("O pedido não atingiu o valor mínimo da loja.");
  }

  let trocoParaCentavos: number | null = null;
  if (entrada.pagamento === "dinheiro" && entrada.trocoParaCentavos !== null) {
    if (!Number.isInteger(entrada.trocoParaCentavos) || entrada.trocoParaCentavos < totalCentavos) {
      return invalido("O valor do troco precisa ser maior que o total.");
    }
    trocoParaCentavos = entrada.trocoParaCentavos;
  }

  return {
    ok: true,
    pedido: {
      tipo: entrada.tipo,
      mesa,
      cliente,
      endereco,
      bairroNome,
      pagamento: entrada.pagamento,
      trocoParaCentavos,
      linhas,
      subtotalCentavos,
      taxaCentavos,
      totalCentavos,
    },
  };
}

function limparEndereco(e: NonNullable<EntradaPedido["endereco"]>) {
  const rua = e.rua.trim().slice(0, LIMITES.rua);
  const numero = e.numero.trim().slice(0, LIMITES.numero);
  if (!rua || !numero) return null;
  return {
    rua,
    numero,
    complemento: e.complemento.trim().slice(0, LIMITES.complemento),
    referencia: e.referencia.trim().slice(0, LIMITES.referencia),
  };
}

function estadoAtual(item: Item | undefined): ItemAtual {
  if (!item) return null;
  return {
    nome: item.nome,
    precoBaseCentavos: item.preco_centavos,
    disponivel: !item.esgotado && gruposAtendiveis(item.grupos_opcoes),
    opcoes: item.grupos_opcoes.flatMap((g) =>
      g.opcoes.map((o) => [o.id, { nome: o.nome, precoExtraCentavos: o.preco_extra_centavos, disponivel: !o.esgotado }] as [
        string,
        { nome: string; precoExtraCentavos: number; disponivel: boolean },
      ]),
    ),
  };
}
