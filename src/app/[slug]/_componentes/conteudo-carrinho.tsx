"use client";

import { formatarReais } from "@/lib/dinheiro";
import { precoLinha } from "@/lib/carrinho/precos";
import type { Aviso, LinhaCarrinho } from "@/lib/carrinho/carrinho";
import { IconeLixeira, IconeMais, IconeMenos } from "./icones";

export function ConteudoCarrinho({
  linhas,
  avisos,
  aoAlterarQuantidade,
  aoRemover,
}: {
  linhas: LinhaCarrinho[];
  avisos: Aviso[];
  aoAlterarQuantidade: (id: string, quantidade: number) => void;
  aoRemover: (id: string) => void;
}) {
  return (
    <div className="space-y-4 px-5 py-4">
      {avisos.length > 0 && <ListaAvisos avisos={avisos} />}

      {linhas.length === 0 ? (
        <p className="py-10 text-center text-zinc-500">Seu carrinho está vazio.</p>
      ) : (
        <ul className="divide-y divide-zinc-100">
          {linhas.map((linha) => (
            <li key={linha.id} className="flex gap-3 py-4">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{linha.nome}</p>
                {linha.opcoes.length > 0 && (
                  <p className="mt-0.5 text-sm text-zinc-600">
                    {linha.opcoes.map((o) => o.nome).join(", ")}
                  </p>
                )}
                {linha.observacao && (
                  <p className="mt-0.5 text-sm text-zinc-500">Obs.: {linha.observacao}</p>
                )}
                <p className="mt-2 font-medium">{formatarReais(precoLinha(linha))}</p>
              </div>

              <div className="flex h-10 items-center self-end rounded-xl border border-zinc-300">
                {linha.quantidade === 1 ? (
                  <button
                    type="button"
                    onClick={() => aoRemover(linha.id)}
                    aria-label={`Remover ${linha.nome}`}
                    className="grid size-10 place-items-center text-zinc-500 hover:text-red-600"
                  >
                    <IconeLixeira className="size-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => aoAlterarQuantidade(linha.id, linha.quantidade - 1)}
                    aria-label={`Diminuir quantidade de ${linha.nome}`}
                    className="grid size-10 place-items-center text-emerald-700"
                  >
                    <IconeMenos className="size-4" />
                  </button>
                )}
                <span className="w-6 text-center text-sm font-medium tabular-nums">{linha.quantidade}</span>
                <button
                  type="button"
                  onClick={() => aoAlterarQuantidade(linha.id, linha.quantidade + 1)}
                  disabled={linha.quantidade >= 99}
                  aria-label={`Aumentar quantidade de ${linha.nome}`}
                  className="grid size-10 place-items-center text-emerald-700 disabled:text-zinc-300"
                >
                  <IconeMais className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ListaAvisos({ avisos }: { avisos: Aviso[] }) {
  return (
    <div role="status" className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
      <p className="font-medium">Seu carrinho foi atualizado</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-5">
        {avisos.map((aviso, i) => (
          <li key={i}>
            {aviso.tipo === "preco"
              ? `${aviso.nome}: preço mudou de ${formatarReais(aviso.antes)} para ${formatarReais(aviso.depois)}`
              : `${aviso.nome} foi removido (${aviso.motivo === "esgotado" ? "esgotou" : "não está mais disponível"})`}
          </li>
        ))}
      </ul>
    </div>
  );
}
