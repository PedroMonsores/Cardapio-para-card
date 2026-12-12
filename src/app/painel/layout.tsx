import type { Metadata } from "next";
import { Suspense } from "react";
import { obterContextoPainel } from "@/lib/painel/sessao";
import { Navegacao, NavegacaoEstatica } from "./_componentes/navegacao";
import { sair } from "./actions";

export const metadata: Metadata = { title: "Painel" };

export default function LayoutPainel({ children }: LayoutProps<"/painel">) {
  return (
    <div className="flex flex-1 flex-col bg-zinc-50">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-4 px-4">
          <span className="font-semibold">Painel</span>
          {/* A sessão é lida dentro do Suspense: o resto do layout sai no shell estático. */}
          <Suspense fallback={<span className="h-4 w-32 animate-pulse rounded bg-zinc-200" />}>
            <ContaDoUsuario />
          </Suspense>
        </div>
        <Suspense fallback={<NavegacaoEstatica />}>
          <Navegacao />
        </Suspense>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">{children}</main>
    </div>
  );
}

async function ContaDoUsuario() {
  const { usuario } = await obterContextoPainel();
  return (
    <form action={sair} className="flex items-center gap-3 text-sm">
      <span className="hidden truncate text-zinc-500 sm:inline">{usuario.email}</span>
      <button
        type="submit"
        className="rounded-lg border border-zinc-300 px-3 py-1.5 hover:bg-zinc-50"
      >
        Sair
      </button>
    </form>
  );
}
