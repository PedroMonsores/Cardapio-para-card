import { describe, expect, it } from "vitest";
import {
  centavosParaCampo,
  esquemaBairros,
  esquemaGrupos,
  esquemaLoja,
  esquemaNovaSenha,
  primeiroErro,
  reaisParaCentavos,
} from "./esquemas";

describe("reaisParaCentavos", () => {
  it("entende os formatos que o dono digita", () => {
    expect(reaisParaCentavos("24,90")).toBe(2490);
    expect(reaisParaCentavos("24.90")).toBe(2490);
    expect(reaisParaCentavos("R$ 1.024,90")).toBe(102490);
    expect(reaisParaCentavos("24")).toBe(2400);
    expect(reaisParaCentavos("0,5")).toBe(50);
  });

  it("recusa o que não é valor", () => {
    expect(reaisParaCentavos("")).toBeNull();
    expect(reaisParaCentavos("abc")).toBeNull();
    expect(reaisParaCentavos("-3")).toBeNull();
    expect(reaisParaCentavos("1,234")).toBeNull();
  });

  it("volta para o campo com vírgula", () => {
    expect(centavosParaCampo(2490)).toBe("24,90");
    expect(centavosParaCampo(5)).toBe("0,05");
  });
});

const lojaValida = {
  nome: "Loja Demo",
  logoUrl: null,
  whatsapp: "(82) 99999-9999",
  pedidoMinimoCentavos: 2000,
  formasPagamento: ["pix", "dinheiro", "pix"],
  chavePix: "  ",
  cidade: "Maceió",
  abertaManual: null,
  horarios: [{ dia: 5, abre: "18:00", fecha: "23:30" }],
};

describe("esquemaLoja", () => {
  it("normaliza WhatsApp, formas de pagamento e chave Pix vazia", () => {
    const r = esquemaLoja.parse(lojaValida);
    expect(r.whatsapp).toBe("5582999999999");
    expect(r.formasPagamento).toEqual(["pix", "dinheiro"]);
    expect(r.chavePix).toBeNull();
  });

  it("recusa WhatsApp sem DDD, nenhuma forma de pagamento e horário inválido", () => {
    expect(esquemaLoja.safeParse({ ...lojaValida, whatsapp: "99999-9999" }).success).toBe(false);
    expect(esquemaLoja.safeParse({ ...lojaValida, formasPagamento: [] }).success).toBe(false);
    expect(esquemaLoja.safeParse({ ...lojaValida, horarios: [{ dia: 1, abre: "25:00", fecha: "23:00" }] }).success).toBe(false);
  });
});

describe("esquemaGrupos", () => {
  const grupo = { id: null, nome: "Tamanho", minimo: 1, maximo: 1, opcoes: [{ id: null, nome: "300 ml", precoExtraCentavos: 0, esgotado: false }] };

  it("aceita um grupo válido", () => {
    expect(esquemaGrupos.safeParse([grupo]).success).toBe(true);
  });

  it("recusa máximo menor que mínimo e grupo sem opções", () => {
    const r1 = esquemaGrupos.safeParse([{ ...grupo, minimo: 2, maximo: 1 }]);
    expect(r1.success).toBe(false);
    const r2 = esquemaGrupos.safeParse([{ ...grupo, opcoes: [] }]);
    expect(!r2.success && primeiroErro(r2.error)).toBe("Cada grupo precisa de pelo menos uma opção.");
  });
});

describe("outros esquemas", () => {
  it("recusa bairros repetidos e senhas diferentes", () => {
    const bairros = esquemaBairros.safeParse([
      { id: null, nome: "Farol", taxaCentavos: 800 },
      { id: null, nome: "farol", taxaCentavos: 700 },
    ]);
    expect(!bairros.success && primeiroErro(bairros.error)).toBe("Há bairros repetidos.");

    const senha = esquemaNovaSenha.safeParse({ senha: "12345678", confirmacao: "87654321" });
    expect(!senha.success && primeiroErro(senha.error)).toBe("As senhas não são iguais.");
  });
});
