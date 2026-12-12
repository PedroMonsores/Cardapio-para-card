// Validação do que o painel envia ao servidor. As mesmas regras do banco
// (supabase/migrations), com mensagens em português para o dono.

import { z } from "zod";

const id = z.string().min(1).max(64);
const centavos = (rotulo: string) =>
  z.number({ error: `${rotulo} inválido.` }).int({ error: `${rotulo} inválido.` }).min(0, { error: `${rotulo} não pode ser negativo.` }).max(10_000_000, { error: `${rotulo} alto demais.` });
const nome = (max: number) =>
  z.string().trim().min(1, { error: "Informe o nome." }).max(max, { error: `Use até ${max} caracteres.` });

export const esquemaCategoria = z.object({ nome: nome(60) });

export const esquemaItem = z.object({
  id: id.nullable(),
  categoriaId: id,
  nome: nome(80),
  descricao: z.string().trim().max(300, { error: "Use até 300 caracteres na descrição." }),
  precoCentavos: centavos("Preço"),
  visivel: z.boolean(),
  fotoUrl: z.url({ error: "Foto inválida." }).nullable(),
});

const esquemaOpcao = z.object({
  id: id.nullable(),
  nome: nome(60),
  precoExtraCentavos: centavos("Preço extra"),
  esgotado: z.boolean(),
});

export const esquemaGrupos = z
  .array(
    z
      .object({
        id: id.nullable(),
        nome: nome(60),
        minimo: z.number().int().min(0).max(20),
        maximo: z.number().int().min(1, { error: "O máximo precisa ser pelo menos 1." }).max(20),
        opcoes: z.array(esquemaOpcao).min(1, { error: "Cada grupo precisa de pelo menos uma opção." }).max(40),
      })
      .refine((g) => g.maximo >= g.minimo, { error: "O máximo não pode ser menor que o mínimo." })
      .refine((g) => g.minimo <= g.opcoes.length, { error: "O mínimo é maior que o número de opções." }),
  )
  .max(10, { error: "Use até 10 grupos por item." });

const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: "Horário inválido." });

export const esquemaLoja = z.object({
  nome: nome(80),
  logoUrl: z.url().nullable(),
  // Aceita "(82) 99999-9999", "82999999999" ou "5582999999999"; grava 55 + DDD + número.
  whatsapp: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .transform((v) => (v.length === 10 || v.length === 11 ? `55${v}` : v))
    .refine((v) => /^55\d{10,11}$/.test(v), { error: "WhatsApp inválido. Use DDD + número." }),
  pedidoMinimoCentavos: centavos("Pedido mínimo"),
  formasPagamento: z
    .array(z.enum(["pix", "dinheiro", "cartao"]))
    .min(1, { error: "Aceite pelo menos uma forma de pagamento." })
    .transform((v) => [...new Set(v)]),
  chavePix: z.string().trim().max(120).transform((v) => (v === "" ? null : v)),
  cidade: z.string().trim().min(1, { error: "Informe a cidade." }).max(40),
  abertaManual: z.boolean().nullable(),
  horarios: z
    .array(z.object({ dia: z.number().int().min(0).max(6), abre: hora, fecha: hora }))
    .max(21)
    .refine((faixas) => faixas.every((f) => f.abre !== f.fecha), { error: "Abertura e fechamento não podem ser iguais." }),
});

export const esquemaBairros = z
  .array(z.object({ id: id.nullable(), nome: nome(60), taxaCentavos: centavos("Taxa") }))
  .max(200)
  .refine((lista) => new Set(lista.map((b) => b.nome.toLowerCase())).size === lista.length, {
    error: "Há bairros repetidos.",
  });

export const esquemaNovaSenha = z
  .object({
    senha: z.string().min(8, { error: "Use pelo menos 8 caracteres." }).max(72),
    confirmacao: z.string(),
  })
  .refine((v) => v.senha === v.confirmacao, { error: "As senhas não são iguais.", path: ["confirmacao"] });

/** Primeira mensagem de erro, para mostrar ao dono. */
export function primeiroErro(erro: z.ZodError): string {
  return erro.issues[0]?.message ?? "Dados inválidos.";
}

/** "24,90", "24.90", "R$ 1.024,90", "24" → centavos; null se não for um valor. */
export function reaisParaCentavos(texto: string): number | null {
  const limpo = texto.replace(/R\$|\s/g, "");
  if (limpo === "") return null;
  // Com vírgula, o ponto é separador de milhar; sem vírgula, o ponto é decimal.
  const normalizado = limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo;
  if (!/^\d+(\.\d{1,2})?$/.test(normalizado)) return null;
  return Math.round(Number(normalizado) * 100);
}

/** 2490 → "24,90" (para campos de edição). */
export function centavosParaCampo(centavos: number): string {
  return (centavos / 100).toFixed(2).replace(".", ",");
}
