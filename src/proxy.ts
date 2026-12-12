import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import {
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
  supabaseConfigurado,
} from "@/lib/supabase/config";

/**
 * Renova a sessão do Supabase e protege o painel.
 * Roda só no painel e no login: o cardápio público não depende de sessão,
 * então continua em cache e rápido.
 */
export async function proxy(request: NextRequest) {
  if (!supabaseConfigurado()) return NextResponse.next({ request });

  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([chave, valor]) =>
          response.headers.set(chave, valor),
        );
      },
    },
  });

  // getClaims valida o token; não troque por getSession no servidor.
  const { data } = await supabase.auth.getClaims();
  const logado = Boolean(data?.claims);
  const { pathname } = request.nextUrl;

  if (!logado && pathname.startsWith("/painel")) {
    return redirecionar(request, response, "/entrar");
  }
  if (logado && pathname === "/entrar") {
    return redirecionar(request, response, "/painel");
  }

  return response;
}

/** Redireciona sem perder os cookies de sessão renovados. */
function redirecionar(request: NextRequest, base: NextResponse, destino: string) {
  const url = request.nextUrl.clone();
  url.pathname = destino;
  url.search = "";
  const redirect = NextResponse.redirect(url);
  base.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  matcher: ["/painel/:path*", "/entrar"],
};
