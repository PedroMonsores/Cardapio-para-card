import { describe, expect, it } from "vitest";
import { statusDaLoja } from "./horario";

// Maceió é UTC-3 o ano todo. 2026-12-11 é uma sexta-feira (dia 5).
const emMaceio = (iso: string) => new Date(`${iso}-03:00`);

const horarios = [
  { dia: 5, abre: "18:00", fecha: "23:30" },
  { dia: 6, abre: "18:00", fecha: "02:00" }, // sábado, vira a madrugada
];

describe("statusDaLoja", () => {
  it("está aberta dentro da faixa", () => {
    expect(statusDaLoja({ horarios, aberta_manual: null }, emMaceio("2026-12-11T19:00:00"))).toEqual({
      aberta: true,
      fechaAs: "23:30",
    });
  });

  it("informa a próxima abertura no mesmo dia", () => {
    expect(statusDaLoja({ horarios, aberta_manual: null }, emMaceio("2026-12-11T10:00:00"))).toEqual({
      aberta: false,
      abreEm: "hoje às 18:00",
    });
  });

  it("informa a abertura de amanhã depois de fechar", () => {
    expect(statusDaLoja({ horarios, aberta_manual: null }, emMaceio("2026-12-11T23:45:00"))).toEqual({
      aberta: false,
      abreEm: "amanhã às 18:00",
    });
  });

  it("continua aberta na madrugada de uma faixa que passa da meia-noite", () => {
    expect(statusDaLoja({ horarios, aberta_manual: null }, emMaceio("2026-12-13T01:30:00"))).toMatchObject({
      aberta: true,
    });
  });

  it("aponta o próximo dia com horário", () => {
    expect(statusDaLoja({ horarios, aberta_manual: null }, emMaceio("2026-12-13T03:00:00"))).toEqual({
      aberta: false,
      abreEm: "sexta às 18:00",
    });
  });

  it("respeita a abertura e o fechamento manuais", () => {
    const madrugada = emMaceio("2026-12-11T04:00:00");
    expect(statusDaLoja({ horarios, aberta_manual: true }, madrugada).aberta).toBe(true);
    expect(statusDaLoja({ horarios, aberta_manual: false }, emMaceio("2026-12-11T19:00:00")).aberta).toBe(false);
  });
});
