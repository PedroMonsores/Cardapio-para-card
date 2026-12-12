"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { formatarReais } from "@/lib/dinheiro";
import type { Resultado } from "@/lib/painel/acao";
import type { CategoriaDoPainel, ItemDoPainel } from "@/lib/painel/dados";
import { centavosParaCampo, reaisParaCentavos } from "@/lib/painel/esquemas";
import { Interruptor } from "../_componentes/interruptor";
import {
  alterarPreco,
  alternarCategoriaVisivel,
  alternarItemEsgotado,
  alternarItemVisivel,
  alternarOpcaoEsgotada,
  criarCategoria,
  excluirCategoria,
  moverCategoria,
  moverItem,
  renomearCategoria,
} from "./actions";

export function EditorCardapio({ categorias, slug }: { categorias: CategoriaDoPainel[]; slug: string }) {
  const [erro, setErro] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Cardápio</h1>
        <Link href={`/${slug}`} target="_blank" className="text-sm text-emerald-700 hover:underline">
          Ver como o cliente vê ↗
        </Link>
      </div>

      {erro && (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{erro}</span>
          <button type="button" onClick={() => setErro(null)} className="font-medium">OK</button>
        </div>
      )}

      {categorias.length === 0 && (
        <p className="rounded-2xl border border-dashed border-zinc-300 p-6 text-center text-zinc-500">
          Comece criando uma categoria, como “Lanches” ou “Bebidas”.
        </p>
      )}

      {categorias.map((categoria, i) => (
        <SecaoCategoria
          key={categoria.id}
          categoria={categoria}
          primeira={i === 0}
          ultima={i === categorias.length - 1}
          aoErro={setErro}
        />
      ))}

      <NovaCategoria aoErro={setErro} />
    </div>
  );
}

function SecaoCategoria({
  categoria,
  primeira,
  ultima,
  aoErro,
}: {
  categoria: CategoriaDoPainel;
  primeira: boolean;
  ultima: boolean;
  aoErro: (m: string) => void;
}) {
  const [pendente, iniciar] = useTransition();
  const executar = (acao: () => Promise<Resultado>) =>
    iniciar(async () => {
      const r = await acao();
      if (!r.ok) aoErro(r.mensagem);
    });

  return (
    <section className={`rounded-2xl border border-zinc-200 bg-white ${pendente ? "opacity-70" : ""}`}>
      <header className="flex flex-wrap items-center gap-2 border-b border-zinc-100 p-3">
        <CampoTexto
          valor={categoria.nome}
          rotulo={`Nome da categoria ${categoria.nome}`}
          aoSalvar={(nome) => renomearCategoria(categoria.id, nome)}
          aoErro={aoErro}
          className="w-full min-w-0 text-lg font-semibold sm:w-auto sm:flex-1"
        />
        <div className="flex w-full items-center gap-1 sm:w-auto">
          <Interruptor
            ligado={categoria.visivel}
            aoMudar={(v) => alternarCategoriaVisivel(categoria.id, v)}
            rotulo={`Mostrar a categoria ${categoria.nome} no cardápio`}
            textoLigado="Visível"
            textoDesligado="Oculta"
            aoErro={aoErro}
          />
          <span className="flex-1 sm:hidden" />
          <BotaoIcone rotulo="Subir categoria" desabilitado={primeira || pendente} aoClicar={() => executar(() => moverCategoria(categoria.id, -1))}>↑</BotaoIcone>
          <BotaoIcone rotulo="Descer categoria" desabilitado={ultima || pendente} aoClicar={() => executar(() => moverCategoria(categoria.id, 1))}>↓</BotaoIcone>
          <BotaoIcone
            rotulo={`Excluir categoria ${categoria.nome}`}
            perigo
            desabilitado={pendente}
            aoClicar={() => {
              const n = categoria.itens.length;
              if (window.confirm(n > 0 ? `Excluir "${categoria.nome}" e os ${n} itens dela?` : `Excluir "${categoria.nome}"?`)) {
                executar(() => excluirCategoria(categoria.id));
              }
            }}
          >
            ×
          </BotaoIcone>
        </div>
      </header>

      <ul className="divide-y divide-zinc-100">
        {categoria.itens.map((item, i) => (
          <LinhaItem key={item.id} item={item} primeiro={i === 0} ultimo={i === categoria.itens.length - 1} aoErro={aoErro} />
        ))}
      </ul>

      <div className="p-3">
        <Link
          href={`/painel/cardapio/item/novo?categoria=${categoria.id}`}
          className="flex h-11 items-center justify-center rounded-xl border border-dashed border-zinc-300 text-sm font-medium text-zinc-600 hover:bg-zinc-50"
        >
          + Novo item em {categoria.nome}
        </Link>
      </div>
    </section>
  );
}

function LinhaItem({ item, primeiro, ultimo, aoErro }: { item: ItemDoPainel; primeiro: boolean; ultimo: boolean; aoErro: (m: string) => void }) {
  const [pendente, iniciar] = useTransition();
  const opcoes = item.grupos_opcoes.flatMap((g) => g.opcoes.map((o) => ({ ...o, grupo: g.nome })));
  const esgotadas = opcoes.filter((o) => o.esgotado).length;

  return (
    <li className={`space-y-3 p-3 ${item.visivel ? "" : "bg-zinc-50"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/painel/cardapio/item/${item.id}`} className="min-w-0 flex-1 font-medium hover:underline">
          {item.nome}
          {!item.visivel && <span className="ml-2 text-xs font-normal text-zinc-500">(oculto)</span>}
        </Link>
        <CampoPreco item={item} aoErro={aoErro} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Interruptor
          ligado={item.esgotado}
          aoMudar={(v) => alternarItemEsgotado(item.id, v)}
          rotulo={`${item.nome} esgotado`}
          textoLigado="Esgotado"
          textoDesligado="Disponível"
          perigo
          aoErro={aoErro}
        />
        <Interruptor
          ligado={item.visivel}
          aoMudar={(v) => alternarItemVisivel(item.id, v)}
          rotulo={`Mostrar ${item.nome} no cardápio`}
          textoLigado="Visível"
          textoDesligado="Oculto"
          aoErro={aoErro}
        />
        <span className="flex-1" />
        <BotaoIcone rotulo={`Subir ${item.nome}`} desabilitado={primeiro || pendente} aoClicar={() => iniciar(async () => { const r = await moverItem(item.id, -1); if (!r.ok) aoErro(r.mensagem); })}>↑</BotaoIcone>
        <BotaoIcone rotulo={`Descer ${item.nome}`} desabilitado={ultimo || pendente} aoClicar={() => iniciar(async () => { const r = await moverItem(item.id, 1); if (!r.ok) aoErro(r.mensagem); })}>↓</BotaoIcone>
      </div>

      {opcoes.length > 0 && (
        <details className="group rounded-xl bg-zinc-50 px-3 py-2 text-sm">
          <summary className="cursor-pointer select-none py-1 text-zinc-600">
            Opções ({opcoes.length}){esgotadas > 0 && <span className="text-red-700"> · {esgotadas} esgotada{esgotadas > 1 ? "s" : ""}</span>}
          </summary>
          <ul className="mt-2 space-y-2">
            {opcoes.map((opcao) => (
              <li key={opcao.id} className="flex items-center justify-between gap-2">
                <span className="min-w-0">
                  <span className="text-zinc-500">{opcao.grupo}: </span>
                  {opcao.nome}
                  {opcao.preco_extra_centavos > 0 && <span className="text-zinc-500"> · +{formatarReais(opcao.preco_extra_centavos)}</span>}
                </span>
                <Interruptor
                  ligado={opcao.esgotado}
                  aoMudar={(v) => alternarOpcaoEsgotada(opcao.id, v)}
                  rotulo={`${opcao.nome} esgotado`}
                  textoLigado="Esgotado"
                  textoDesligado="Disponível"
                  perigo
                  aoErro={aoErro}
                />
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}

/** Preço editável na própria lista; salva ao sair do campo (RF-26). */
function CampoPreco({ item, aoErro }: { item: ItemDoPainel; aoErro: (m: string) => void }) {
  const [texto, setTexto] = useState(centavosParaCampo(item.preco_centavos));
  const [estado, setEstado] = useState<"parado" | "salvando" | "salvo">("parado");
  const [salvoAntes, setSalvoAntes] = useState(item.preco_centavos);

  // O servidor mudou o preço (ex.: editado em outra tela): acompanha.
  if (salvoAntes !== item.preco_centavos) {
    setSalvoAntes(item.preco_centavos);
    setTexto(centavosParaCampo(item.preco_centavos));
  }

  async function salvar() {
    const centavos = reaisParaCentavos(texto);
    if (centavos === null) {
      aoErro(`Preço inválido em ${item.nome}. Use o formato 24,90.`);
      setTexto(centavosParaCampo(item.preco_centavos));
      return;
    }
    if (centavos === item.preco_centavos) return;
    setEstado("salvando");
    const r = await alterarPreco(item.id, centavos);
    if (!r.ok) {
      aoErro(r.mensagem);
      setTexto(centavosParaCampo(item.preco_centavos));
      setEstado("parado");
      return;
    }
    setEstado("salvo");
    setTimeout(() => setEstado("parado"), 2000);
  }

  return (
    <label className="flex items-center gap-2">
      <span className="sr-only">Preço de {item.nome}</span>
      <span className={`w-12 text-right text-xs ${estado === "salvo" ? "text-emerald-700" : "text-zinc-400"}`} aria-live="polite">
        {estado === "salvando" ? "salvando" : estado === "salvo" ? "✓ salvo" : ""}
      </span>
      <span className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-zinc-500">R$</span>
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value.replace(/[^\d,.]/g, ""))}
          onBlur={salvar}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          inputMode="decimal"
          className="h-10 w-28 rounded-xl border border-zinc-300 pr-3 pl-9 text-right tabular-nums outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
        />
      </span>
    </label>
  );
}

function CampoTexto({
  valor,
  rotulo,
  aoSalvar,
  aoErro,
  className = "",
}: {
  valor: string;
  rotulo: string;
  aoSalvar: (valor: string) => Promise<Resultado>;
  aoErro: (m: string) => void;
  className?: string;
}) {
  const [texto, setTexto] = useState(valor);
  const [anterior, setAnterior] = useState(valor);
  if (anterior !== valor) {
    setAnterior(valor);
    setTexto(valor);
  }

  return (
    <input
      aria-label={rotulo}
      value={texto}
      maxLength={60}
      onChange={(e) => setTexto(e.target.value)}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      onBlur={async () => {
        if (texto.trim() === valor) return;
        const r = await aoSalvar(texto);
        if (!r.ok) {
          aoErro(r.mensagem);
          setTexto(valor);
        }
      }}
      className={`h-10 rounded-lg border border-transparent bg-transparent px-2 outline-none hover:border-zinc-200 focus:border-emerald-600 focus:bg-white ${className}`}
    />
  );
}

function NovaCategoria({ aoErro }: { aoErro: (m: string) => void }) {
  const [nome, setNome] = useState("");
  const [pendente, iniciar] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        iniciar(async () => {
          const r = await criarCategoria(nome);
          if (r.ok) setNome("");
          else aoErro(r.mensagem);
        });
      }}
      className="flex gap-2"
    >
      <input
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        placeholder="Nova categoria"
        aria-label="Nome da nova categoria"
        maxLength={60}
        className="h-12 min-w-0 flex-1 rounded-xl border border-zinc-300 bg-white px-4 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
      />
      <button type="submit" disabled={pendente || !nome.trim()} className="h-12 rounded-xl bg-emerald-600 px-5 font-medium text-white disabled:bg-zinc-300">
        {pendente ? "Criando…" : "Criar"}
      </button>
    </form>
  );
}

function BotaoIcone({
  rotulo,
  aoClicar,
  desabilitado,
  perigo = false,
  children,
}: {
  rotulo: string;
  aoClicar: () => void;
  desabilitado?: boolean;
  perigo?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      title={rotulo}
      onClick={aoClicar}
      disabled={desabilitado}
      className={`grid size-10 place-items-center rounded-xl text-lg disabled:opacity-30 ${perigo ? "text-red-600 hover:bg-red-50" : "text-zinc-600 hover:bg-zinc-100"}`}
    >
      {children}
    </button>
  );
}
