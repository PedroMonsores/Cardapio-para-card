import type { Cardapio, GrupoOpcoes, Item } from "./tipos";

// Cópia local da loja "demo" de supabase/seed.sql.
// Só é usada quando o Supabase não está configurado, para a demo funcionar logo após clonar.

let sequencia = 0;
const id = (prefixo: string) => `${prefixo}-${++sequencia}`;

const opcoes = (lista: [string, number, boolean?][]) =>
  lista.map(([nome, preco, esgotado = false], i) => ({
    id: id("opcao"),
    nome,
    preco_extra_centavos: preco,
    esgotado,
    ordem: i + 1,
  }));

const grupo = (nome: string, minimo: number, maximo: number, lista: [string, number, boolean?][], ordem: number): GrupoOpcoes => ({
  id: id("grupo"),
  nome,
  minimo,
  maximo,
  ordem,
  opcoes: opcoes(lista),
});

const item = (dados: Partial<Item> & Pick<Item, "nome" | "preco_centavos" | "ordem">): Item => ({
  id: id("item"),
  descricao: "",
  foto_url: null,
  esgotado: false,
  grupos_opcoes: [],
  ...dados,
});

export const CARDAPIO_EXEMPLO: Cardapio = {
  loja: {
    id: "loja-demo",
    slug: "demo",
    nome: "Loja Demo",
    logo_url: "/demo/logo.svg",
    whatsapp: "5582999999999",
    horarios: [
      { dia: 2, abre: "18:00", fecha: "23:30" },
      { dia: 3, abre: "18:00", fecha: "23:30" },
      { dia: 4, abre: "18:00", fecha: "23:30" },
      { dia: 5, abre: "18:00", fecha: "23:59" },
      { dia: 6, abre: "18:00", fecha: "23:59" },
      { dia: 0, abre: "17:00", fecha: "23:00" },
    ],
    // Sempre aberta na vitrine: quem visita de dia precisa conseguir ir até o checkout.
    // O seed do banco mantém o horário normal.
    aberta_manual: true,
    pedido_minimo_centavos: 2000,
    formas_pagamento: ["pix", "dinheiro", "cartao"],
    chave_pix: "pix@lojademo.com.br",
    cidade: "Maceió",
  },
  categorias: [
    {
      id: "cat-acai",
      nome: "Açaí",
      ordem: 1,
      itens: [
        item({
          nome: "Açaí no copo", foto_url: "/demo/acai.svg",
          descricao: "Açaí cremoso batido na hora. Escolha o tamanho e os complementos.",
          preco_centavos: 1400,
          ordem: 1,
          grupos_opcoes: [
            grupo("Tamanho", 1, 1, [["300 ml", 0], ["500 ml", 600], ["700 ml", 1200]], 1),
            grupo(
              "Complementos",
              0,
              4,
              [["Granola", 0], ["Banana", 0], ["Leite em pó", 200], ["Leite condensado", 200], ["Paçoca", 200], ["Morango", 300]],
              2,
            ),
          ],
        }),
      ],
    },
    {
      id: "cat-burguer",
      nome: "Hambúrgueres",
      ordem: 2,
      itens: [
        item({
          nome: "X-Burguer", foto_url: "/demo/xburguer.svg",
          descricao: "Pão brioche, hambúrguer de 150 g, queijo prato e molho da casa.",
          preco_centavos: 2400,
          ordem: 1,
          grupos_opcoes: [
            grupo("Ponto da carne", 1, 1, [["Mal passado", 0], ["Ao ponto", 0], ["Bem passado", 0]], 1),
            grupo("Adicionais", 0, 3, [["Bacon", 400], ["Queijo extra", 300], ["Ovo", 250]], 2),
          ],
        }),
        item({ nome: "Smash duplo", foto_url: "/demo/smash.svg", descricao: "Dois smash de 90 g, cheddar e cebola caramelizada.", preco_centavos: 3200, ordem: 2 }),
        item({ nome: "X-Salada", foto_url: "/demo/xsalada.svg", descricao: "Hambúrguer de 150 g, queijo, alface, tomate e maionese.", preco_centavos: 2600, ordem: 3 }),
      ],
    },
    {
      id: "cat-bebidas",
      nome: "Bebidas",
      ordem: 3,
      itens: [
        item({ nome: "Refrigerante lata", foto_url: "/demo/refrigerante.svg", descricao: "350 ml", preco_centavos: 600, ordem: 1 }),
        item({ nome: "Suco natural", foto_url: "/demo/suco.svg", descricao: "500 ml, sabor do dia", preco_centavos: 900, esgotado: true, ordem: 2 }),
        item({ nome: "Água mineral", foto_url: "/demo/agua.svg", descricao: "500 ml", preco_centavos: 400, ordem: 3 }),
      ],
    },
  ],
  bairros: [
    { id: "b1", nome: "Centro", taxa_centavos: 800 },
    { id: "b2", nome: "Farol", taxa_centavos: 800 },
    { id: "b3", nome: "Jatiúca", taxa_centavos: 700 },
    { id: "b4", nome: "Pajuçara", taxa_centavos: 600 },
    { id: "b5", nome: "Ponta Verde", taxa_centavos: 600 },
  ],
};
