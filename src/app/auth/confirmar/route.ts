import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { criarClienteServidor } from "@/lib/supabase/servidor";

/**
 * Destino dos links enviados por e-mail (recuperação de senha).
 * Aceita o fluxo PKCE (?code=) e o de template com token (?token_hash=&type=).
 * Só redireciona para dentro do painel, para o link não virar porta para outro site.
 */
export async function GET(request: NextRequest) {
  const busca = request.nextUrl.searchParams;
  const proximo = busca.get("proximo") ?? "/painel";
  const destino = proximo.startsWith("/painel") && !proximo.startsWith("//") ? proximo : "/painel";

  const supabase = await criarClienteServidor();
  const code = busca.get("code");
  const tokenHash = busca.get("token_hash");
  const tipo = busca.get("type") as EmailOtpType | null;

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && tipo
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tipo })
      : { error: new Error("Link sem código.") };

  const url = request.nextUrl.clone();
  url.search = "";
  if (error) {
    url.pathname = "/entrar";
    url.searchParams.set("erro", "link");
  } else {
    url.pathname = destino;
  }
  return NextResponse.redirect(url);
}
