import { describe, expect, it } from "vitest";
import { calcularMetricas, formatarDuracao, inicioDaJanela, mediana } from "./metricas";

describe("calcularMetricas", () => {
  it("calcula conversão, ticket médio e mediana do tempo", () => {
    const m = calcularMetricas(
      [
        { total_centavos: 5000, duracao_segundos: 90 },
        { total_centavos: 3000, duracao_segundos: 150 },
        { total_centavos: 4000, duracao_segundos: null },
      ],
      [{ visitas: 20 }, { visitas: 10 }],
    );
    expect(m).toEqual({
      visitas: 30,
      pedidos: 3,
      conversao: 0.1,
      faturamentoCentavos: 12000,
      ticketMedioCentavos: 4000,
      medianaSegundos: 120,
    });
  });

  it("não divide por zero sem visitas ou pedidos", () => {
    expect(calcularMetricas([], [])).toMatchObject({ conversao: null, ticketMedioCentavos: null, medianaSegundos: null });
  });

  it("limita a conversão em 100%", () => {
    expect(calcularMetricas([{ total_centavos: 1, duracao_segundos: 1 }, { total_centavos: 1, duracao_segundos: 1 }], [{ visitas: 1 }]).conversao).toBe(1);
  });
});

describe("auxiliares", () => {
  it("mediana", () => {
    expect(mediana([3, 1, 2])).toBe(2);
    expect(mediana([])).toBeNull();
  });

  it("formatarDuracao", () => {
    expect(formatarDuracao(40)).toBe("40 s");
    expect(formatarDuracao(95)).toBe("1 min 35 s");
    expect(formatarDuracao(120)).toBe("2 min");
  });

  it("inicioDaJanela usa o dia de Maceió", () => {
    // 01:00 UTC de 13/12 ainda é 12/12 em Maceió (UTC-3)
    expect(inicioDaJanela(1, new Date("2026-12-13T01:00:00Z"))).toBe("2026-12-12");
    expect(inicioDaJanela(7, new Date("2026-12-12T15:00:00Z"))).toBe("2026-12-06");
  });
});
