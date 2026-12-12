import { describe, expect, it } from "vitest";
import {
  adicionar,
  alterarQuantidade,
  conferir,
  desserializar,
  remover,
  serializar,
  VALIDADE_MS,
  type ItemNoCatalogo,
  type NovaLinha,
} from "./carrinho";

let contador = 0;
const gerarId = () => `l${++contador}`;

const acai = (opcaoId = "500", observacao = ""): NovaLinha => ({
  itemId: "acai",
  nome: "Açaí no copo",
  precoBaseCentavos: 1400,
  opcoes: [{ grupoId: "tam", grupoNome: "Tamanho", opcaoId, nome: `${opcaoId} ml`, precoExtraCentavos: 600 }],
  quantidade: 1,
  observacao,
});

describe("adicionar", () => {
  it("junta o mesmo item com as mesmas opções e observação", () => {
    let linhas = adicionar([], acai(), gerarId);
    linhas = adicionar(linhas, { ...acai(), quantidade: 2 }, gerarId);
    expect(linhas).toHaveLength(1);
    expect(linhas[0].quantidade).toBe(3);
  });

  it("separa opções ou observações diferentes", () => {
    let linhas = adicionar([], acai("500"), gerarId);
    linhas = adicionar(linhas, acai("700"), gerarId);
    linhas = adicionar(linhas, acai("500", "pouca granola"), gerarId);
    expect(linhas).toHaveLength(3);
  });

  it("limita a quantidade a 99", () => {
    const linhas = adicionar([], { ...acai(), quantidade: 150 }, gerarId);
    expect(linhas[0].quantidade).toBe(99);
  });
});

describe("alterarQuantidade e remover", () => {
  it("altera, e remove quando chega a zero", () => {
    const [linha] = adicionar([], acai(), gerarId);
    expect(alterarQuantidade([linha], linha.id, 4)[0].quantidade).toBe(4);
    expect(alterarQuantidade([linha], linha.id, 0)).toEqual([]);
    expect(remover([linha], linha.id)).toEqual([]);
  });
});

describe("conferir", () => {
  const catalogo = (sobrescrever: Partial<ItemNoCatalogo> = {}, opcao = { disponivel: true, preco: 600 }) =>
    (itemId: string): ItemNoCatalogo | null =>
      itemId === "acai"
        ? {
            nome: "Açaí no copo",
            precoBaseCentavos: 1400,
            disponivel: true,
            opcoes: new Map([["500", { nome: "500 ml", precoExtraCentavos: opcao.preco, disponivel: opcao.disponivel }]]),
            ...sobrescrever,
          }
        : null;

  it("mantém o carrinho sem avisos quando nada mudou", () => {
    const linhas = adicionar([], acai(), gerarId);
    expect(conferir(linhas, catalogo())).toEqual({ linhas, avisos: [] });
  });

  it("atualiza o preço e avisa", () => {
    const linhas = adicionar([], acai(), gerarId);
    const resultado = conferir(linhas, catalogo({ precoBaseCentavos: 1500 }));
    expect(resultado.linhas[0].precoBaseCentavos).toBe(1500);
    expect(resultado.avisos).toEqual([{ tipo: "preco", nome: "Açaí no copo", antes: 2000, depois: 2100 }]);
  });

  it("remove item esgotado, opção esgotada ou item que sumiu", () => {
    const linhas = adicionar([], acai(), gerarId);
    expect(conferir(linhas, catalogo({ disponivel: false })).avisos[0]).toMatchObject({ motivo: "esgotado" });
    expect(conferir(linhas, catalogo({}, { disponivel: false, preco: 600 })).linhas).toEqual([]);
    expect(conferir(linhas, () => null).avisos[0]).toMatchObject({ motivo: "indisponivel" });
  });
});

describe("persistência", () => {
  it("volta o que foi salvo", () => {
    const linhas = adicionar([], acai(), gerarId);
    expect(desserializar(serializar(linhas, 1000), 2000)).toEqual(linhas);
  });

  it("descarta carrinho vencido ou inválido", () => {
    const linhas = adicionar([], acai(), gerarId);
    expect(desserializar(serializar(linhas, 0), VALIDADE_MS + 1)).toEqual([]);
    expect(desserializar("{quebrado", 0)).toEqual([]);
    expect(desserializar(JSON.stringify({ versao: 99, salvoEm: 0, linhas }), 0)).toEqual([]);
    expect(desserializar(null, 0)).toEqual([]);
  });
});
