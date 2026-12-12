"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ItemDoPainel } from "@/lib/painel/dados";
import { centavosParaCampo, reaisParaCentavos } from "@/lib/painel/esquemas";
import { CampoFoto } from "../../../_componentes/campo-foto";
import { excluirItem, salvarGrupos, salvarItem } from "../../actions";

type OpcaoEditavel = { chave: string; id: string | null; nome: string; preco: string; esgotado: boolean };
type GrupoEditavel = { chave: string; id: string | null; nome: string; minimo: number; maximo: number; opcoes: OpcaoEditavel[] };

const novaChave = () => crypto.randomUUID();
const novaOpcao = (): OpcaoEditavel => ({ chave: novaChave(), id: null, nome: "", preco: "0,00", esgotado: false });

export function FormularioItem({
  lojaId,
  item,
  categorias,
  categoriaInicial,
}: {
  lojaId: string;
  item: (ItemDoPainel & { categoria_id: string }) | null;
  categorias: { id: string; nome: string }[];
  categoriaInicial: string | null;
}) {
  const router = useRouter();
  const [nome, setNome] = useState(item?.nome ?? "");
  const [descricao, setDescricao] = useState(item?.descricao ?? "");
  const [preco, setPreco] = useState(item ? centavosParaCampo(item.preco_centavos) : "");
  const [categoriaId, setCategoriaId] = useState(item?.categoria_id ?? categoriaInicial ?? categorias[0]?.id ?? "");
  const [visivel, setVisivel] = useState(item?.visivel ?? true);
  const [fotoUrl, setFotoUrl] = useState<string | null>(item?.foto_url ?? null);
  const [grupos, setGrupos] = useState<GrupoEditavel[]>(
    (item?.grupos_opcoes ?? []).map((g) => ({
      chave: g.id,
      id: g.id,
      nome: g.nome,
      minimo: g.minimo,
      maximo: g.maximo,
      opcoes: g.opcoes.map((o) => ({ chave: o.id, id: o.id, nome: o.nome, preco: centavosParaCampo(o.preco_extra_centavos), esgotado: o.esgotado })),
    })),
  );
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  const mudarGrupo = (chave: string, mudanca: Partial<GrupoEditavel>) =>
    setGrupos((atual) => atual.map((g) => (g.chave === chave ? { ...g, ...mudanca } : g)));
  const mudarOpcao = (grupo: GrupoEditavel, chave: string, mudanca: Partial<OpcaoEditavel>) =>
    mudarGrupo(grupo.chave, { opcoes: grupo.opcoes.map((o) => (o.chave === chave ? { ...o, ...mudanca } : o)) });

  function salvar() {
    setErro(null);
    const precoCentavos = reaisParaCentavos(preco);
    if (precoCentavos === null) return setErro("Preço inválido. Use o formato 24,90.");

    const gruposParaSalvar: { id: string | null; nome: string; minimo: number; maximo: number; opcoes: { id: string | null; nome: string; precoExtraCentavos: number; esgotado: boolean }[] }[] = [];
    for (const g of grupos) {
      const opcoes: { id: string | null; nome: string; precoExtraCentavos: number; esgotado: boolean }[] = [];
      for (const o of g.opcoes) {
        const extra = reaisParaCentavos(o.preco || "0");
        if (extra === null) return setErro(`Preço extra inválido em “${o.nome || "opção sem nome"}”.`);
        opcoes.push({ id: o.id, nome: o.nome, precoExtraCentavos: extra, esgotado: o.esgotado });
      }
      gruposParaSalvar.push({ id: g.id, nome: g.nome, minimo: g.minimo, maximo: g.maximo, opcoes });
    }

    iniciar(async () => {
      const r = await salvarItem({ id: item?.id ?? null, categoriaId, nome, descricao, precoCentavos, visivel, fotoUrl });
      if (!r.ok) return setErro(r.mensagem);
      const rg = await salvarGrupos(r.dados.id, gruposParaSalvar);
      if (!rg.ok) {
        setErro(`Item salvo, mas as opções não: ${rg.mensagem}`);
        if (!item) router.replace(`/painel/cardapio/item/${r.dados.id}`);
        return;
      }
      router.push("/painel/cardapio");
    });
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        salvar();
      }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{item ? "Editar item" : "Novo item"}</h1>
        <Link href="/painel/cardapio" className="text-sm text-zinc-600 hover:underline">Voltar</Link>
      </div>

      <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-4">
        <Campo rotulo="Nome">
          <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} required className={estilo} />
        </Campo>
        <Campo rotulo="Descrição (opcional)">
          <textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={300} rows={3} className={`${estilo} h-auto py-3`} />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Preço">
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-zinc-500">R$</span>
              <input value={preco} onChange={(e) => setPreco(e.target.value.replace(/[^\d,.]/g, ""))} inputMode="decimal" placeholder="0,00" className={`${estilo} pl-11`} />
            </div>
          </Campo>
          <Campo rotulo="Categoria">
            <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} className={estilo}>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>{c.nome}</option>
              ))}
            </select>
          </Campo>
        </div>
        <label className="flex items-center gap-3">
          <input type="checkbox" checked={visivel} onChange={(e) => setVisivel(e.target.checked)} className="size-5 accent-emerald-600" />
          Mostrar no cardápio
        </label>
        <CampoFoto lojaId={lojaId} url={fotoUrl} aoMudar={setFotoUrl} />
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Opções e adicionais</h2>
          <p className="text-sm text-zinc-600">Tamanho, ponto da carne, complementos. O mínimo 1 torna o grupo obrigatório.</p>
        </div>

        {grupos.map((grupo) => (
          <div key={grupo.chave} className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4">
            <div className="flex items-end gap-2">
              <Campo rotulo="Nome do grupo" classe="flex-1">
                <input value={grupo.nome} onChange={(e) => mudarGrupo(grupo.chave, { nome: e.target.value })} maxLength={60} placeholder="Ex.: Tamanho" className={estilo} />
              </Campo>
              <button type="button" onClick={() => setGrupos((a) => a.filter((g) => g.chave !== grupo.chave))} className="h-12 rounded-xl px-3 text-sm text-red-600 hover:bg-red-50">
                Remover grupo
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Campo rotulo="Mínimo de escolhas">
                <input type="number" min={0} max={20} value={grupo.minimo} onChange={(e) => mudarGrupo(grupo.chave, { minimo: Number(e.target.value) })} className={estilo} />
              </Campo>
              <Campo rotulo="Máximo de escolhas">
                <input type="number" min={1} max={20} value={grupo.maximo} onChange={(e) => mudarGrupo(grupo.chave, { maximo: Number(e.target.value) })} className={estilo} />
              </Campo>
            </div>

            <ul className="space-y-2">
              {grupo.opcoes.map((opcao) => (
                <li key={opcao.chave} className="flex flex-wrap items-center gap-2 rounded-xl bg-zinc-50 p-2">
                  <input value={opcao.nome} onChange={(e) => mudarOpcao(grupo, opcao.chave, { nome: e.target.value })} maxLength={60} placeholder="Opção" aria-label="Nome da opção" className={`${estilo} h-11 min-w-0 flex-1 basis-40`} />
                  <div className="relative w-32 shrink-0">
                    <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-zinc-500">+R$</span>
                    <input value={opcao.preco} onChange={(e) => mudarOpcao(grupo, opcao.chave, { preco: e.target.value.replace(/[^\d,.]/g, "") })} inputMode="decimal" aria-label={`Preço extra de ${opcao.nome || "opção"}`} className={`${estilo} h-11 pl-12`} />
                  </div>
                  <label className="flex items-center gap-1.5 text-sm">
                    <input type="checkbox" checked={opcao.esgotado} onChange={(e) => mudarOpcao(grupo, opcao.chave, { esgotado: e.target.checked })} className="size-4 accent-red-600" />
                    Esgotado
                  </label>
                  <button type="button" aria-label={`Remover ${opcao.nome || "opção"}`} onClick={() => mudarGrupo(grupo.chave, { opcoes: grupo.opcoes.filter((o) => o.chave !== opcao.chave) })} className="grid size-11 place-items-center rounded-xl text-red-600 hover:bg-red-50">
                    ×
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => mudarGrupo(grupo.chave, { opcoes: [...grupo.opcoes, novaOpcao()] })} className="h-11 rounded-xl border border-dashed border-zinc-300 px-4 text-sm font-medium text-zinc-600 hover:bg-zinc-50">
              + Opção
            </button>
          </div>
        ))}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setGrupos((a) => [...a, { chave: novaChave(), id: null, nome: "Tamanho", minimo: 1, maximo: 1, opcoes: [novaOpcao()] }])}
            className="h-11 rounded-xl border border-zinc-300 bg-white px-4 text-sm font-medium hover:bg-zinc-50"
          >
            + Escolha obrigatória (ex.: tamanho)
          </button>
          <button
            type="button"
            onClick={() => setGrupos((a) => [...a, { chave: novaChave(), id: null, nome: "Adicionais", minimo: 0, maximo: 3, opcoes: [novaOpcao()] }])}
            className="h-11 rounded-xl border border-zinc-300 bg-white px-4 text-sm font-medium hover:bg-zinc-50"
          >
            + Adicionais opcionais
          </button>
        </div>
      </section>

      {erro && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{erro}</p>}

      <div className="sticky bottom-0 -mx-4 flex gap-3 border-t border-zinc-200 bg-zinc-50/95 px-4 py-3 backdrop-blur">
        {item && (
          <button
            type="button"
            disabled={salvando}
            onClick={() => {
              if (!window.confirm(`Excluir "${item.nome}"?`)) return;
              iniciar(async () => {
                const r = await excluirItem(item.id);
                if (r.ok) router.push("/painel/cardapio");
                else setErro(r.mensagem);
              });
            }}
            className="h-12 rounded-xl px-4 font-medium text-red-600 hover:bg-red-50"
          >
            Excluir
          </button>
        )}
        <button type="submit" disabled={salvando} className="h-12 flex-1 rounded-xl bg-emerald-600 font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
          {salvando ? "Salvando…" : "Salvar item"}
        </button>
      </div>
    </form>
  );
}

const estilo =
  "h-12 w-full rounded-xl border border-zinc-300 bg-white px-4 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20";

function Campo({ rotulo, classe = "", children }: { rotulo: string; classe?: string; children: React.ReactNode }) {
  return (
    <label className={`block ${classe}`}>
      <span className="mb-1.5 block text-sm font-medium">{rotulo}</span>
      {children}
    </label>
  );
}
