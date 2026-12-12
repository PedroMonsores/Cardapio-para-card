import { describe, expect, it } from "vitest";
import { crc16, pixCopiaECola, textoPix } from "./pix";

describe("pixCopiaECola", () => {
  it("reproduz o exemplo do manual do BR Code do Banco Central", () => {
    expect(
      pixCopiaECola({
        chave: "123e4567-e12b-12d1-a456-426655440000",
        nome: "Fulano de Tal",
        cidade: "BRASILIA",
        valorCentavos: null,
      }),
    ).toBe(
      "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D",
    );
  });

  it("inclui valor e identificador, e o CRC confere", () => {
    const codigo = pixCopiaECola({
      chave: "pix@lojademo.com.br",
      nome: "Açaí & Burguer da Praia Ltda",
      cidade: "Maceió",
      valorCentavos: 5300,
      identificador: "PED-0427",
    });
    expect(codigo).toContain("540553.00");
    expect(codigo).toContain("5925Acai Burguer da Praia Lt");
    expect(codigo).toContain("6006Maceio");
    expect(codigo).toContain("62110507PED0427");
    expect(crc16(codigo.slice(0, -4))).toBe(codigo.slice(-4));
  });
});

describe("textoPix", () => {
  it("tira acentos e símbolos e respeita o limite", () => {
    expect(textoPix("São Miguel dos Milagres", 15)).toBe("Sao Miguel dos");
    expect(textoPix("  Lanchonete 🍔 do Zé!  ", 25)).toBe("Lanchonete do Ze");
  });
});
