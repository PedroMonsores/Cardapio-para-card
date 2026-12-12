import { describe, expect, it } from "vitest";
import {
  gruposAtendiveis,
  precoLinha,
  precoMinimo,
  precoUnitario,
  subtotal,
  validarSelecao,
  type GrupoParaValidar,
} from "./precos";

const tamanho: GrupoParaValidar = {
  id: "tam",
  nome: "Tamanho",
  minimo: 1,
  maximo: 1,
  opcoes: [
    { id: "300", preco_extra_centavos: 0, esgotado: false },
    { id: "500", preco_extra_centavos: 600, esgotado: false },
    { id: "700", preco_extra_centavos: 1200, esgotado: false },
  ],
};

const complementos: GrupoParaValidar = {
  id: "comp",
  nome: "Complementos",
  minimo: 0,
  maximo: 2,
  opcoes: [
    { id: "granola", preco_extra_centavos: 0, esgotado: false },
    { id: "morango", preco_extra_centavos: 300, esgotado: false },
    { id: "pacoca", preco_extra_centavos: 200, esgotado: true },
  ],
};

const opcao = (precoExtraCentavos: number) => ({
  grupoId: "g",
  grupoNome: "G",
  opcaoId: String(precoExtraCentavos),
  nome: "x",
  precoExtraCentavos,
});

describe("preços", () => {
  it("soma base e opções por unidade e multiplica pela quantidade", () => {
    const linha = { precoBaseCentavos: 1400, opcoes: [opcao(600), opcao(300)], quantidade: 2 };
    expect(precoUnitario(linha)).toBe(2300);
    expect(precoLinha(linha)).toBe(4600);
  });

  it("soma o subtotal de várias linhas", () => {
    expect(
      subtotal([
        { precoBaseCentavos: 2400, opcoes: [opcao(400)], quantidade: 1 },
        { precoBaseCentavos: 600, opcoes: [], quantidade: 3 },
      ]),
    ).toBe(4600);
  });
});

describe("validarSelecao", () => {
  it("exige o grupo obrigatório", () => {
    expect(validarSelecao([tamanho], {})).toEqual({ tam: "Escolha o tamanho." });
    expect(validarSelecao([tamanho], { tam: ["500"] })).toEqual({});
  });

  it("respeita o máximo", () => {
    expect(validarSelecao([complementos], { comp: ["granola", "morango", "x"] })).toEqual({});
    expect(
      validarSelecao([{ ...complementos, maximo: 1 }], { comp: ["granola", "morango"] }),
    ).toEqual({ comp: "Escolha no máximo 1." });
  });

  it("não conta opção esgotada", () => {
    expect(validarSelecao([{ ...complementos, minimo: 1 }], { comp: ["pacoca"] })).toEqual({
      comp: "Escolha pelo menos 1.",
    });
  });
});

describe("precoMinimo", () => {
  it("soma as opções mais baratas dos grupos obrigatórios", () => {
    expect(precoMinimo(1400, [tamanho, complementos])).toBe(1400);
    expect(precoMinimo(1400, [{ ...tamanho, opcoes: tamanho.opcoes.slice(1) }])).toBe(2000);
  });

  it("ignora opções esgotadas", () => {
    const comEsgotado = {
      ...tamanho,
      opcoes: [{ ...tamanho.opcoes[0], esgotado: true }, ...tamanho.opcoes.slice(1)],
    };
    expect(precoMinimo(1400, [comEsgotado])).toBe(2000);
  });
});

describe("gruposAtendiveis", () => {
  it("é falso quando um grupo obrigatório não tem opções disponíveis", () => {
    const tudoEsgotado = { ...tamanho, opcoes: tamanho.opcoes.map((o) => ({ ...o, esgotado: true })) };
    expect(gruposAtendiveis([tamanho, complementos])).toBe(true);
    expect(gruposAtendiveis([tudoEsgotado])).toBe(false);
  });
});
