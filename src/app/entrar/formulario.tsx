"use client";

import { useActionState } from "react";
import { entrar, type EstadoEntrar } from "./actions";

const estadoInicial: EstadoEntrar = { erro: null, email: "" };

export function FormularioEntrar() {
  const [estado, acao, enviando] = useActionState(entrar, estadoInicial);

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

      {estado.erro && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {estado.erro}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="h-12 rounded-xl bg-emerald-600 font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
      >
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
