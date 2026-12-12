import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./config";

/**
 * Cliente com a chave secreta: ignora a RLS. Só para o servidor e só onde o
 * código já validou tudo (ex.: gravar o pedido depois de recalcular os preços).
 */
export function criarClienteAdmin() {
  const chave = process.env.SUPABASE_SECRET_KEY;
  if (!SUPABASE_URL || !chave) {
    throw new Error("SUPABASE_SECRET_KEY não configurada: o servidor não consegue gravar pedidos.");
  }
  return createClient(SUPABASE_URL, chave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
