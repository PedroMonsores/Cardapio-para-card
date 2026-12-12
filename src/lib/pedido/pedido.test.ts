import { describe, expect, it } from "vitest";
import { CARDAPIO_EXEMPLO } from "../cardapio-exemplo";
import type { Cardapio } from "../tipos";
import { calcularPedido } from "./calcular";
import { linkWhatsApp, montarMensagem } from "./mensagem";
import type { EntradaPedido } from "./tipos";

// Sábado, 2026-12-12, 20:00 em Maceió: loja demo aberta (18:00 às 23:59).
const ABERTA = new Date("2026-12-12T20:00:00-03:00");
const FECHADA = new Date("2026-12-12T10:00:00-03:00");

const itens = CARDAPIO_EXEMPLO.categorias.flatMap((c) => c.itens);
const item = (nome: string) => itens.find((i) => i.nome === nome)!;
const opcao = (itemNome: string, opcaoNome: string) =>
  item(itemNome).grupos_opcoes.flatMap((g) => g.opcoes).find((o) => o.nome === opcaoNome)!.id;
const bairro = (nome: string) => CARDAPIO_EXEMPLO.bairros.find((b) => b.nome === nome)!.id;

const base = (sobrescrever: Partial<EntradaPedido> = {}): EntradaPedido => ({
  tipo: "entrega",
  mesa: null,
  cliente: "Maria",
  endereco: { rua: "Rua Exemplo", numero: "123", complemento: "apto 202", referencia: "em frente à padaria", bairroId: bairro("Ponta Verde") },
  pagamento: "dinheiro",
  trocoParaCentavos: 10000,
  linhas: [
    {
      itemId: item("Açaí no copo").id,
      opcaoIds: [opcao("Açaí no copo", "500 ml"), opcao("Açaí no copo", "Leite em pó"), opcao("Açaí no copo", "Morango")],
      quantidade: 2,
      observacao: "pouca granola",
    },
    {
      itemId: item("X-Burguer").id,
      opcaoIds: [opcao("X-Burguer", "Ao ponto"), opcao("X-Burguer", "Bacon")],
      quantidade: 1,
      observacao: "",
    },
  ],
  // Açaí: (14 + 6 + 2 + 3) × 2 = 50; X-Burguer: 24 + 4 = 28; entrega 6 → 84
  totalEsperadoCentavos: 8400,
  duracaoSegundos: 95,
  ...sobrescrever,
});

describe("calcularPedido", () => {
  it("recalcula preços, taxa e total pelo cardápio", () => {
    const r = calcularPedido(CARDAPIO_EXEMPLO, base(), ABERTA);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.pedido.subtotalCentavos).toBe(7800);
    expect(r.pedido.taxaCentavos).toBe(600);
    expect(r.pedido.totalCentavos).toBe(8400);
    expect(r.pedido.linhas[0]).toMatchObject({ precoUnitarioCentavos: 2500, totalCentavos: 5000 });
  });

  it("devolve o carrinho quando o total visto pelo cliente não bate (RF-19)", () => {
    const r = calcularPedido(CARDAPIO_EXEMPLO, base({ totalEsperadoCentavos: 100 }), ABERTA);
    expect(r).toMatchObject({ ok: false, tipo: "carrinho" });
  });

  it("devolve o carrinho com o estado atual quando um item esgotou", () => {
    const suco = item("Suco natural");
    const r = calcularPedido(
      CARDAPIO_EXEMPLO,
      base({ linhas: [{ itemId: suco.id, opcaoIds: [], quantidade: 3, observacao: "" }] }),
      ABERTA,
    );
    expect(r.ok).toBe(false);
    if (r.ok || r.tipo !== "carrinho") throw new Error("esperava carrinho");
    expect(r.itens[suco.id]).toMatchObject({ nome: "Suco natural", disponivel: false });
  });

  it("recusa loja fechada, sem tamanho obrigatório e troco menor que o total", () => {
    const seguindoHorario: Cardapio = { ...CARDAPIO_EXEMPLO, loja: { ...CARDAPIO_EXEMPLO.loja, aberta_manual: null } };
    expect(calcularPedido(seguindoHorario, base(), FECHADA)).toMatchObject({ ok: false, mensagem: "A loja está fechada. Abre hoje às 18:00." });

    const semTamanho = base();
    semTamanho.linhas[0].opcaoIds = [opcao("Açaí no copo", "Morango")];
    expect(calcularPedido(CARDAPIO_EXEMPLO, semTamanho, ABERTA)).toMatchObject({ ok: false, tipo: "invalido" });

    expect(calcularPedido(CARDAPIO_EXEMPLO, base({ trocoParaCentavos: 5000 }), ABERTA)).toMatchObject({
      ok: false,
      mensagem: "O valor do troco precisa ser maior que o total.",
    });
  });

  it("não cobra entrega na retirada e exige mesa válida", () => {
    const retirada = calcularPedido(CARDAPIO_EXEMPLO, base({ tipo: "retirada", endereco: null, totalEsperadoCentavos: 7800 }), ABERTA);
    expect(retirada.ok && retirada.pedido.taxaCentavos).toBe(0);

    expect(calcularPedido(CARDAPIO_EXEMPLO, base({ tipo: "mesa", mesa: "<script>", endereco: null, totalEsperadoCentavos: 7800 }), ABERTA)).toMatchObject({ ok: false });
  });

  it("aplica o pedido mínimo e a forma de pagamento da loja", () => {
    const agua = { itemId: item("Água mineral").id, opcaoIds: [], quantidade: 1, observacao: "" };
    expect(calcularPedido(CARDAPIO_EXEMPLO, base({ tipo: "retirada", endereco: null, linhas: [agua], totalEsperadoCentavos: 400 }), ABERTA)).toMatchObject({
      ok: false,
      mensagem: "O pedido não atingiu o valor mínimo da loja.",
    });

    const soPix: Cardapio = { ...CARDAPIO_EXEMPLO, loja: { ...CARDAPIO_EXEMPLO.loja, formas_pagamento: ["pix"] } };
    expect(calcularPedido(soPix, base(), ABERTA)).toMatchObject({ ok: false, tipo: "invalido" });
  });

  it("aceita pedido fora do horário na loja demo da vitrine (sempre aberta)", () => {
    expect(calcularPedido(CARDAPIO_EXEMPLO, base(), FECHADA).ok).toBe(true);
  });
});

describe("montarMensagem", () => {
  it("segue o formato do PRD", () => {
    const r = calcularPedido(CARDAPIO_EXEMPLO, base(), ABERTA);
    if (!r.ok) throw new Error("esperava pedido válido");
    expect(montarMensagem(r.pedido, CARDAPIO_EXEMPLO.loja, 427)).toBe(
      [
        "*Pedido #0427 – Loja Demo*",
        "Entrega",
        "",
        "*Itens*",
        "2x Açaí no copo – R$ 50,00",
        "   Tamanho: 500 ml",
        "   + Leite em pó, + Morango",
        "   Obs.: pouca granola",
        "1x X-Burguer – R$ 28,00",
        "   Ponto da carne: Ao ponto",
        "   + Bacon",
        "",
        "Subtotal: R$ 78,00",
        "Entrega (Ponta Verde): R$ 6,00",
        "*Total: R$ 84,00*",
        "",
        "*Cliente:* Maria",
        "*Endereço:* Rua Exemplo, 123, apto 202 – Ponta Verde",
        "Referência: em frente à padaria",
        "*Pagamento:* Dinheiro, troco para R$ 100,00",
      ].join("\n"),
    );
  });

  it("mostra a mesa e a chave Pix", () => {
    const r = calcularPedido(
      CARDAPIO_EXEMPLO,
      base({ tipo: "mesa", mesa: "7", endereco: null, pagamento: "pix", trocoParaCentavos: null, totalEsperadoCentavos: 7800 }),
      ABERTA,
    );
    if (!r.ok) throw new Error("esperava pedido válido");
    const texto = montarMensagem(r.pedido, CARDAPIO_EXEMPLO.loja, 1);
    expect(texto).toContain("Mesa 7");
    expect(texto).not.toContain("Endereço");
    expect(texto).not.toContain("Subtotal");
    expect(texto).toContain("*Pagamento:* Pix\nChave Pix: pix@lojademo.com.br");
  });

  it("codifica o texto no link do WhatsApp", () => {
    expect(linkWhatsApp("55 82 99999-9999", "*Total:* R$ 10,00\nok")).toBe(
      "https://wa.me/5582999999999?text=*Total%3A*%20R%24%2010%2C00%0Aok",
    );
  });
});

describe("link de conferência", () => {
  it("vai no fim da mensagem quando o pedido é gravado", () => {
    const r = calcularPedido(CARDAPIO_EXEMPLO, base(), ABERTA);
    if (!r.ok) throw new Error("esperava pedido válido");
    const texto = montarMensagem(r.pedido, CARDAPIO_EXEMPLO.loja, 12, "https://exemplo.com/painel/pedidos/12");
    expect(texto.endsWith("\n\nPara a loja conferir: https://exemplo.com/painel/pedidos/12")).toBe(true);
  });
});
