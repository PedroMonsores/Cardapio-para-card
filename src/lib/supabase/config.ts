// Variáveis públicas do Supabase (seguras no navegador; a RLS protege os dados).
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** Permite rodar e fazer build sem Supabase configurado (ex.: primeiro clone). */
export function supabaseConfigurado(): boolean {
  return SUPABASE_URL !== "" && SUPABASE_PUBLISHABLE_KEY !== "";
}
