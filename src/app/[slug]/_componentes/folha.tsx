"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { IconeFechar } from "./icones";

/**
 * Painel que sobe de baixo no celular e vira janela centralizada em telas largas.
 * Usa <dialog> nativo: foco preso, Esc fecha e o leitor de tela entende como modal.
 */
export function Folha({
  aberta,
  aoFechar,
  titulo,
  children,
  rodape,
}: {
  aberta: boolean;
  aoFechar: () => void;
  titulo: string;
  children: ReactNode;
  rodape?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (aberta && !dialogo.open) dialogo.showModal();
    if (!aberta && dialogo.open) dialogo.close();
  }, [aberta]);

  return (
    <dialog
      ref={ref}
      onClose={aoFechar}
      onClick={(evento) => {
        // Toque no fundo escurecido fecha.
        if (evento.target === ref.current) aoFechar();
      }}
      aria-label={titulo}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none rounded-t-3xl bg-white p-0 text-zinc-900 backdrop:bg-black/50 sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      <div className="flex max-h-[92dvh] flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-zinc-100 px-5 py-3">
          <h2 className="text-lg font-semibold">{titulo}</h2>
          <button
            type="button"
            onClick={aoFechar}
            aria-label="Fechar"
            className="-mr-2 grid size-11 place-items-center rounded-full text-zinc-500 hover:bg-zinc-100"
          >
            <IconeFechar />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {rodape && <div className="border-t border-zinc-100 p-4">{rodape}</div>}
      </div>
    </dialog>
  );
}
