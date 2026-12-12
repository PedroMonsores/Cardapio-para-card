// Métricas do piloto (PRD, "Objetivos e métricas de sucesso"), calculadas a partir
// das visitas por dia e dos pedidos gravados.

export type PedidoParaMetrica = { total_centavos: number; duracao_segundos: number | null };

export type Metricas = {
  visitas: number;
  pedidos: number;
  /** Pedidos gerados ÷ visitas; null sem visitas. */
  conversao: number | null;
  faturamentoCentavos: number;
  ticketMedioCentavos: number | null;
  /** Mediana do tempo entre abrir o cardápio e gerar o pedido. Meta do PRD: até 2 min. */
  medianaSegundos: number | null;
};

export function mediana(valores: number[]): number | null {
  if (valores.length === 0) return null;
  const ordenados = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(ordenados.length / 2);
  return ordenados.length % 2 === 1 ? ordenados[meio] : (ordenados[meio - 1] + ordenados[meio]) / 2;
}

export function calcularMetricas(pedidos: PedidoParaMetrica[], visitasPorDia: { visitas: number }[]): Metricas {
  const visitas = visitasPorDia.reduce((s, d) => s + d.visitas, 0);
  const faturamentoCentavos = pedidos.reduce((s, p) => s + p.total_centavos, 0);
  const duracoes = pedidos.map((p) => p.duracao_segundos).filter((d): d is number => d !== null);

  return {
    visitas,
    pedidos: pedidos.length,
    // Um visitante pode gerar mais de um pedido na mesma sessão: limita em 100%.
    conversao: visitas > 0 ? Math.min(1, pedidos.length / visitas) : null,
    faturamentoCentavos,
    ticketMedioCentavos: pedidos.length > 0 ? Math.round(faturamentoCentavos / pedidos.length) : null,
    medianaSegundos: mediana(duracoes),
  };
}

/** 95 → "1 min 35 s"; 40 → "40 s" */
export function formatarDuracao(segundos: number): string {
  const s = Math.round(segundos);
  if (s < 60) return `${s} s`;
  const min = Math.floor(s / 60);
  const resto = s % 60;
  return resto === 0 ? `${min} min` : `${min} min ${resto} s`;
}

/** Primeiro dia (AAAA-MM-DD, fuso de Maceió) de uma janela que termina hoje. */
export function inicioDaJanela(dias: number, agora: Date): string {
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Maceio" }).format(agora);
  const data = new Date(`${hoje}T12:00:00Z`);
  data.setUTCDate(data.getUTCDate() - (dias - 1));
  return data.toISOString().slice(0, 10);
}
