"use client";

import { useMemo, useState } from "react";
import { formatarReais } from "@/lib/dinheiro";
import { precoUnitario, validarSelecao, type OpcaoEscolhida } from "@/lib/carrinho/precos";
import type { NovaLinha } from "@/lib/carrinho/carrinho";
import type { GrupoOpcoes, Item } from "@/lib/tipos";
import { FotoItem } from "./foto-item";
import { IconeMais, IconeMenos } from "./icones";

const LIMITE_OBSERVACAO = 140;

/** Conteúdo da tela do item. Recebe `key={item.id}` no pai para começar zerado a cada item. */
export function ConteudoItem({
  item,
  podeAdicionar,
  aoAdicionar,
}: {
  item: Item;
  podeAdicionar: boolean;
  aoAdicionar: (linha: NovaLinha) => void;
}) {
  const [selecionadas, setSelecionadas] = useState<Record<string, string[]>>({});
  const [quantidade, setQuantidade] = useState(1);
  const [observacao, setObservacao] = useState("");
  const [mostrarErros, setMostrarErros] = useState(false);

  const erros = useMemo(() => validarSelecao(item.grupos_opcoes, selecionadas), [item, selecionadas]);

  const opcoesEscolhidas: OpcaoEscolhida[] = item.grupos_opcoes.flatMap((grupo) =>
    (selecionadas[grupo.id] ?? []).flatMap((opcaoId) => {
      const opcao = grupo.opcoes.find((o) => o.id === opcaoId);
      return opcao
        ? [{ grupoId: grupo.id, grupoNome: grupo.nome, opcaoId, nome: opcao.nome, precoExtraCentavos: opcao.preco_extra_centavos }]
        : [];
    }),
  );
  const total = precoUnitario({ precoBaseCentavos: item.preco_centavos, opcoes: opcoesEscolhidas }) * quantidade;

  function alternar(grupo: GrupoOpcoes, opcaoId: string) {
    setSelecionadas((atual) => {
      const ids = atual[grupo.id] ?? [];
      if (ids.includes(opcaoId)) {
        // Grupo de escolha única e obrigatório: tocar de novo não desmarca.
        if (grupo.maximo === 1 && grupo.minimo === 1) return atual;
        return { ...atual, [grupo.id]: ids.filter((id) => id !== opcaoId) };
      }
      if (grupo.maximo === 1) return { ...atual, [grupo.id]: [opcaoId] };
      if (ids.length >= grupo.maximo) return atual;
      return { ...atual, [grupo.id]: [...ids, opcaoId] };
    });
  }

  function adicionar() {
    if (Object.keys(erros).length > 0) {
      setMostrarErros(true);
      const primeiro = item.grupos_opcoes.find((g) => erros[g.id]);
      if (primeiro) document.getElementById(`grupo-${primeiro.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    aoAdicionar({
      itemId: item.id,
      nome: item.nome,
      precoBaseCentavos: item.preco_centavos,
      opcoes: opcoesEscolhidas,
      quantidade,
      observacao: observacao.trim(),
    });
  }

  return (
    <div>
      <div className="space-y-6 px-5 py-4">
        {item.foto_url && (
          <FotoItem url={item.foto_url} nome={item.nome} className="aspect-[4/3] w-full rounded-2xl" sizes="(min-width: 640px) 512px, 100vw" />
        )}
        {item.descricao && <p className="text-zinc-600">{item.descricao}</p>}

        {item.grupos_opcoes.map((grupo) => {
          const ids = selecionadas[grupo.id] ?? [];
          const unica = grupo.maximo === 1;
          const cheio = !unica && ids.length >= grupo.maximo;
          const erro = mostrarErros ? erros[grupo.id] : undefined;

          return (
            <fieldset key={grupo.id} id={`grupo-${grupo.id}`} className="scroll-mt-4">
              <legend className="flex w-full items-baseline justify-between gap-3">
                <span className="font-semibold">{grupo.nome}</span>
                <span className={`text-xs ${erro ? "font-medium text-red-600" : "text-zinc-500"}`}>
                  {descreverRegra(grupo)}
                </span>
              </legend>
              {erro && <p className="mt-1 text-sm text-red-600" role="alert">{erro}</p>}

              <div className="mt-2 divide-y divide-zinc-100 rounded-2xl border border-zinc-200">
                {grupo.opcoes.map((opcao) => {
                  const marcada = ids.includes(opcao.id);
                  const bloqueada = opcao.esgotado || (cheio && !marcada);
                  return (
                    <label
                      key={opcao.id}
                      className={`flex min-h-12 items-center gap-3 px-4 py-2 ${bloqueada ? "opacity-50" : "cursor-pointer"}`}
                    >
                      <input
                        type={unica ? "radio" : "checkbox"}
                        name={`grupo-${grupo.id}`}
                        checked={marcada}
                        disabled={bloqueada}
                        onChange={() => alternar(grupo, opcao.id)}
                        onClick={() => {
                          // Rádio opcional: tocar de novo desmarca.
                          if (unica && marcada && grupo.minimo === 0) alternar(grupo, opcao.id);
                        }}
                        className="size-5 accent-emerald-600"
                      />
                      <span className="flex-1">{opcao.nome}</span>
                      <span className="text-sm text-zinc-600">
                        {opcao.esgotado ? "Esgotado" : opcao.preco_extra_centavos > 0 ? `+ ${formatarReais(opcao.preco_extra_centavos)}` : ""}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
        })}

        <label className="block">
          <span className="font-semibold">Alguma observação?</span>
          <textarea
            value={observacao}
            onChange={(e) => setObservacao(e.target.value.slice(0, LIMITE_OBSERVACAO))}
            rows={2}
            placeholder="Ex.: sem cebola, pouca granola"
            className="mt-2 w-full resize-none rounded-2xl border border-zinc-300 px-4 py-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
          />
          <span className="block text-right text-xs text-zinc-500">
            {observacao.length}/{LIMITE_OBSERVACAO}
          </span>
        </label>
      </div>

      <div className="sticky bottom-0 flex items-center gap-3 border-t border-zinc-100 bg-white p-4">
        <Contador valor={quantidade} minimo={1} aoMudar={setQuantidade} rotulo={item.nome} />
        <button
          type="button"
          onClick={adicionar}
          disabled={!podeAdicionar}
          className="flex h-12 flex-1 items-center justify-between gap-2 rounded-xl bg-emerald-700 px-4 font-medium text-white hover:bg-emerald-800 disabled:bg-zinc-300"
        >
          <span>{podeAdicionar ? "Adicionar" : "Indisponível"}</span>
          <span>{formatarReais(total)}</span>
        </button>
      </div>
    </div>
  );
}

function descreverRegra(grupo: GrupoOpcoes): string {
  if (grupo.minimo === 1 && grupo.maximo === 1) return "Obrigatório · escolha 1";
  if (grupo.minimo > 0) return `Obrigatório · ${grupo.minimo} a ${grupo.maximo}`;
  return grupo.maximo === 1 ? "Opcional" : `Opcional · até ${grupo.maximo}`;
}

export function Contador({
  valor,
  minimo,
  aoMudar,
  rotulo,
}: {
  valor: number;
  minimo: number;
  aoMudar: (valor: number) => void;
  rotulo: string;
}) {
  return (
    <div className="flex h-12 items-center rounded-xl border border-zinc-300">
      <button
        type="button"
        onClick={() => aoMudar(valor - 1)}
        disabled={valor <= minimo}
        aria-label={`Diminuir quantidade de ${rotulo}`}
        className="grid size-11 place-items-center text-emerald-700 disabled:text-zinc-300"
      >
        <IconeMenos />
      </button>
      <span className="w-6 text-center font-medium tabular-nums" aria-live="polite">{valor}</span>
      <button
        type="button"
        onClick={() => aoMudar(Math.min(99, valor + 1))}
        disabled={valor >= 99}
        aria-label={`Aumentar quantidade de ${rotulo}`}
        className="grid size-11 place-items-center text-emerald-700 disabled:text-zinc-300"
      >
        <IconeMais />
      </button>
    </div>
  );
}
