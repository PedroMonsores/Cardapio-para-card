"use client";

import { useActionState, useSyncExternalStore } from "react";
import { entrar, type EstadoEntrar } from "./actions";

const estadoInicial: EstadoEntrar = { erro: null, email: "" };

export function FormularioEntrar() {
  const [estado, acao, enviando] = useActionState(entrar, estadoInicial);
  // /entrar?erro=link: o link do e-mail expirou ou já foi usado.
  const linkInvalido = useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get("erro") === "link",
    () => false,
  );

  return (
    <form action={acao} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">E-mail</span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          defaultValue={estado.email}
          className="h-12 rounded-xl border border-zinc-300 px-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Senha</span>
        <input
          type="password"
          name="senha"
          autoComplete="current-password"
          required
          className="h-12 rounded-xl border border-zinc-300 px-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
        />
      </label>

      {linkInvalido && !estado.erro && (
        <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          O link expirou ou já foi usado. Peça um novo em “Esqueci minha senha”.
        </p>
      )}

      {estado.erro && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {estado.erro}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="h-12 rounded-xl bg-emerald-700 font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
      >
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
