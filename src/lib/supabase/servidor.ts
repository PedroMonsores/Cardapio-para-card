import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";

/**
 * Cliente com a sessão do usuário (lê os cookies).
 * Com Cache Components, só pode ser usado dentro de <Suspense>,
 * em Server Actions ou em Route Handlers. Crie um por requisição.
 */
export async function criarClienteServidor() {
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Server Components não gravam cookies. O proxy (src/proxy.ts)
          // já renova a sessão antes da renderização.
        }
      },
    },
  });
}
