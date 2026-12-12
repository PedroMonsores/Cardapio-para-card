"use client";

import { useOptimistic, useTransition } from "react";
import type { Resultado } from "@/lib/painel/acao";

/**
 * Liga/desliga com um toque (RF-25). Muda na hora e desfaz se o servidor recusar.
 * `ligado` vem do servidor; depois da ação, a página é renderizada de novo com o valor salvo.
 */
export function Interruptor({
  ligado,
  aoMudar,
  rotulo,
  textoLigado,
  textoDesligado,
  perigo = false,
  aoErro,
}: {
  ligado: boolean;
  aoMudar: (valor: boolean) => Promise<Resultado>;
  rotulo: string;
  textoLigado: string;
  textoDesligado: string;
  /** Destaca em vermelho quando ligado (ex.: "Esgotado"). */
  perigo?: boolean;
  aoErro?: (mensagem: string) => void;
}) {
  const [valor, setValorOtimista] = useOptimistic(ligado);
  const [pendente, iniciar] = useTransition();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={valor}
      aria-label={rotulo}
      disabled={pendente}
      onClick={() =>
        iniciar(async () => {
          setValorOtimista(!valor);
          const resultado = await aoMudar(!valor);
          if (!resultado.ok) aoErro?.(resultado.mensagem);
        })
      }
      className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-medium transition-colors disabled:opacity-70 ${
        valor ? (perigo ? "bg-red-100 text-red-800" : "bg-emerald-100 text-emerald-800") : "bg-zinc-100 text-zinc-600"
      }`}
    >
      <span className={`size-2 rounded-full ${valor ? (perigo ? "bg-red-500" : "bg-emerald-500") : "bg-zinc-400"}`} aria-hidden />
      {valor ? textoLigado : textoDesligado}
    </button>
  );
}
