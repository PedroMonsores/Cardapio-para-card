const formatador = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** 123456 → "R$ 1.234,56" (com espaço comum, para caber em mensagens). */
export function formatarReais(centavos: number): string {
  return formatador.format(centavos / 100).replace(/ /g, " ");
}
