"use client";

import Link from "next/link";
import { useActionState } from "react";
import { solicitarRecuperacao, type EstadoRecuperar } from "./actions";

const inicial: EstadoRecuperar = { enviado: false, erro: null };

export default function PaginaRecuperar() {
  const [estado, acao, enviando] = useActionState(solicitarRecuperacao, inicial);

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-6 py-16">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Recuperar senha</h1>
        <p className="text-zinc-600">Enviamos um link para você criar uma senha nova.</p>
      </div>

      {estado.enviado ? (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-emerald-900">
          Se esse e-mail tiver uma conta, o link chega em instantes. Confira também a caixa de spam.
        </p>
      ) : (
        <form action={acao} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">E-mail</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              className="h-12 rounded-xl border border-zinc-300 px-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
            />
          </label>
          {estado.erro && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{estado.erro}</p>}
          <button type="submit" disabled={enviando} className="h-12 rounded-xl bg-emerald-600 font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
            {enviando ? "Enviando…" : "Enviar link"}
          </button>
        </form>
      )}

      <Link href="/entrar" className="text-center text-sm text-zinc-500 hover:text-zinc-800">
        Voltar para o login
      </Link>
    </main>
  );
}
