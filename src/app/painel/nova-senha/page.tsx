"use client";

import { useActionState } from "react";
import { definirNovaSenha, type EstadoNovaSenha } from "./actions";

const inicial: EstadoNovaSenha = { erro: null };
const estilo =
  "h-12 rounded-xl border border-zinc-300 bg-white px-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20";

export default function PaginaNovaSenha() {
  const [estado, acao, enviando] = useActionState(definirNovaSenha, inicial);

  return (
    <div className="mx-auto max-w-sm space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Nova senha</h1>
        <p className="text-zinc-600">Use pelo menos 8 caracteres.</p>
      </div>
      <form action={acao} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Nova senha</span>
          <input type="password" name="senha" autoComplete="new-password" minLength={8} required className={estilo} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Repita a senha</span>
          <input type="password" name="confirmacao" autoComplete="new-password" minLength={8} required className={estilo} />
        </label>
        {estado.erro && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{estado.erro}</p>}
        <button type="submit" disabled={enviando} className="h-12 rounded-xl bg-emerald-700 font-medium text-white hover:bg-emerald-800 disabled:opacity-60">
          {enviando ? "Salvando…" : "Salvar nova senha"}
        </button>
      </form>
    </div>
  );
}
