"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { formatarReais } from "@/lib/dinheiro";
import { statusDaLoja, type StatusLoja } from "@/lib/horario";
import { gruposAtendiveis, precoMinimo, quantidadeTotal, subtotal } from "@/lib/carrinho/precos";
import type { Aviso, ItemNoCatalogo } from "@/lib/carrinho/carrinho";
import { conferirCarrinho, useCarrinho } from "@/lib/carrinho/use-carrinho";
import type { Cardapio, Categoria, Item } from "@/lib/tipos";
import { ConteudoCarrinho, ListaAvisos } from "./conteudo-carrinho";
import { ConteudoItem } from "./conteudo-item";
import { Folha } from "./folha";
import { FotoItem } from "./foto-item";
import { IconeBusca, IconeFechar, IconeSacola } from "./icones";

export function CardapioDaLoja({ cardapio }: { cardapio: Cardapio }) {
  const { loja, categorias } = cardapio;
  const chave = `carrinho:${loja.slug}`;
  const carrinho = useCarrinho(chave);
  const status = useStatusLoja(loja);

  const [busca, setBusca] = useState("");
  const [itemAberto, setItemAberto] = useState<Item | null>(null);
  const [carrinhoAberto, setCarrinhoAberto] = useState(false);
  const [avisos, setAvisos] = useState<Aviso[]>([]);

  const catalogo = useMemo(() => montarCatalogo(categorias), [categorias]);

  // RF-13: ao abrir a página, confere o carrinho salvo com preços e esgotados atuais.
  useEffect(() => {
    const encontrados = conferirCarrinho(chave, (id) => catalogo.get(id) ?? null);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- depende do localStorage, só existe depois de montar
    if (encontrados.length > 0) setAvisos(encontrados);
  }, [chave, catalogo]);

  const filtradas = useMemo(() => filtrar(categorias, busca), [categorias, busca]);
  const total = subtotal(carrinho.linhas);
  const quantidade = quantidadeTotal(carrinho.linhas);
  const faltaParaMinimo = Math.max(0, loja.pedido_minimo_centavos - total);

  return (
    <>
      <main className="mx-auto w-full max-w-2xl pb-32">
        <Cabecalho loja={loja} status={status} />

        <div className="sticky top-0 z-10 border-b border-zinc-100 bg-white/95 backdrop-blur">
          <div className="px-4 pt-3">
            <label className="flex h-11 items-center gap-2 rounded-xl bg-zinc-100 px-3 text-zinc-500 focus-within:ring-2 focus-within:ring-emerald-600/30">
              <IconeBusca className="size-5 shrink-0" />
              <span className="sr-only">Buscar no cardápio</span>
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar no cardápio"
                className="h-full flex-1 bg-transparent text-base text-zinc-900 outline-none placeholder:text-zinc-500"
              />
              {busca && (
                <button type="button" onClick={() => setBusca("")} aria-label="Limpar busca" className="grid size-8 place-items-center">
                  <IconeFechar className="size-4" />
                </button>
              )}
            </label>
          </div>
          <BarraCategorias categorias={filtradas} />
        </div>

        {filtradas.length === 0 ? (
          <p className="px-4 py-16 text-center text-zinc-500">Nenhum item encontrado para “{busca}”.</p>
        ) : (
          <div className="space-y-8 px-4 pt-6">
            {filtradas.map((categoria) => (
              <section key={categoria.id} id={`cat-${categoria.id}`} aria-labelledby={`titulo-${categoria.id}`} className="scroll-mt-32">
                <h2 id={`titulo-${categoria.id}`} className="mb-3 text-lg font-semibold">
                  {categoria.nome}
                </h2>
                <ul className="divide-y divide-zinc-100">
                  {categoria.itens.map((item) => (
                    <li key={item.id}>
                      <CartaoItem item={item} aoAbrir={() => setItemAberto(item)} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </main>

      {quantidade > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 p-4">
          <button
            type="button"
            onClick={() => setCarrinhoAberto(true)}
            className="mx-auto flex h-14 w-full max-w-md items-center gap-3 rounded-2xl bg-emerald-600 px-4 font-medium text-white shadow-lg hover:bg-emerald-700"
          >
            <span className="relative">
              <IconeSacola className="size-6" />
              <span className="absolute -top-2 -right-2 grid min-w-5 place-items-center rounded-full bg-white px-1 text-xs font-semibold text-emerald-700">
                {quantidade}
              </span>
            </span>
            <span className="flex-1 text-left">Ver carrinho</span>
            <span>{formatarReais(total)}</span>
          </button>
        </div>
      )}

      <Folha aberta={itemAberto !== null} aoFechar={() => setItemAberto(null)} titulo={itemAberto?.nome ?? ""}>
        {itemAberto && (
          <ConteudoItem
            key={itemAberto.id}
            item={itemAberto}
            podeAdicionar={itemDisponivel(itemAberto)}
            aoAdicionar={(linha) => {
              carrinho.adicionar(linha);
              setItemAberto(null);
            }}
          />
        )}
      </Folha>

      <Folha
        aberta={carrinhoAberto}
        aoFechar={() => {
          setCarrinhoAberto(false);
          setAvisos([]);
        }}
        titulo="Seu pedido"
        rodape={
          carrinho.linhas.length > 0 && (
            <RodapeCarrinho total={total} faltaParaMinimo={faltaParaMinimo} minimo={loja.pedido_minimo_centavos} status={status} />
          )
        }
      >
        <ConteudoCarrinho
          linhas={carrinho.linhas}
          avisos={avisos}
          aoAlterarQuantidade={carrinho.alterarQuantidade}
          aoRemover={carrinho.remover}
        />
      </Folha>

      {avisos.length > 0 && !carrinhoAberto && quantidade === 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md p-4">
          <ListaAvisos avisos={avisos} />
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------

function Cabecalho({ loja, status }: { loja: Cardapio["loja"]; status: StatusLoja | null }) {
  return (
    <header className="flex items-center gap-4 px-4 pt-6 pb-4">
      <FotoItem url={loja.logo_url} nome={loja.nome} className="size-16 shrink-0 rounded-2xl" sizes="64px" />
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-semibold tracking-tight">{loja.nome}</h1>
        <p className="mt-0.5 flex items-center gap-1.5 text-sm" aria-live="polite">
          {status === null ? (
            <span className="h-4 w-40 animate-pulse rounded bg-zinc-200" />
          ) : status.aberta ? (
            <>
              <span className="size-2 rounded-full bg-emerald-500" aria-hidden />
              <span className="text-emerald-700">Aberta agora</span>
              {status.fechaAs && <span className="text-zinc-500">· fecha às {status.fechaAs}</span>}
            </>
          ) : (
            <>
              <span className="size-2 rounded-full bg-red-500" aria-hidden />
              <span className="text-red-700">Fechada</span>
              {status.abreEm && <span className="text-zinc-500">· abre {status.abreEm}</span>}
            </>
          )}
        </p>
        {loja.pedido_minimo_centavos > 0 && (
          <p className="text-sm text-zinc-500">Pedido mínimo {formatarReais(loja.pedido_minimo_centavos)}</p>
        )}
      </div>
    </header>
  );
}

function BarraCategorias({ categorias }: { categorias: Categoria[] }) {
  const [ativa, setAtiva] = useState<string | null>(categorias[0]?.id ?? null);
  const barra = useRef<HTMLDivElement>(null);
  const ids = categorias.map((c) => c.id).join(",");

  // Destaca a categoria que está na tela enquanto o cliente rola (RF-02).
  useEffect(() => {
    const secoes = ids
      .split(",")
      .map((id) => document.getElementById(`cat-${id}`))
      .filter((s): s is HTMLElement => s !== null);
    const observador = new IntersectionObserver(
      (entradas) => {
        const visivel = entradas
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visivel) setAtiva(visivel.target.id.replace("cat-", ""));
      },
      { rootMargin: "-130px 0px -60% 0px" },
    );
    secoes.forEach((s) => observador.observe(s));
    return () => observador.disconnect();
  }, [ids]);

  // Mantém o botão da categoria ativa visível na barra.
  useEffect(() => {
    const botao = barra.current?.querySelector<HTMLElement>(`[data-categoria="${ativa}"]`);
    if (botao && barra.current) {
      barra.current.scrollTo({ left: botao.offsetLeft - 16, behavior: "smooth" });
    }
  }, [ativa]);

  if (categorias.length < 2) return <div className="h-3" />;

  return (
    <nav aria-label="Categorias">
      <div ref={barra} className="flex gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none]">
        {categorias.map((categoria) => (
          <button
            key={categoria.id}
            type="button"
            data-categoria={categoria.id}
            aria-current={ativa === categoria.id ? "true" : undefined}
            onClick={() => {
              setAtiva(categoria.id);
              document.getElementById(`cat-${categoria.id}`)?.scrollIntoView({ behavior: "smooth" });
            }}
            className={`h-9 shrink-0 rounded-full px-4 text-sm font-medium transition-colors ${
              ativa === categoria.id ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
            }`}
          >
            {categoria.nome}
          </button>
        ))}
      </div>
    </nav>
  );
}

function CartaoItem({ item, aoAbrir }: { item: Item; aoAbrir: () => void }) {
  const disponivel = itemDisponivel(item);
  const temObrigatorio = item.grupos_opcoes.some((g) => g.minimo > 0);
  const preco = precoMinimo(item.preco_centavos, item.grupos_opcoes);

  return (
    <button
      type="button"
      onClick={aoAbrir}
      disabled={!disponivel}
      className="flex w-full items-start gap-4 py-4 text-left disabled:cursor-not-allowed"
    >
      <div className={`min-w-0 flex-1 ${disponivel ? "" : "opacity-50"}`}>
        <p className="font-medium">{item.nome}</p>
        {item.descricao && <p className="mt-1 line-clamp-2 text-sm text-zinc-600">{item.descricao}</p>}
        <p className="mt-2 text-sm font-medium">
          {disponivel ? (
            <>
              {temObrigatorio && <span className="font-normal text-zinc-500">a partir de </span>}
              {formatarReais(preco)}
            </>
          ) : (
            <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-xs">Esgotado</span>
          )}
        </p>
      </div>
      {item.foto_url && (
        <FotoItem
          url={item.foto_url}
          nome={item.nome}
          className={`size-24 shrink-0 rounded-2xl ${disponivel ? "" : "opacity-50 grayscale"}`}
          sizes="96px"
        />
      )}
    </button>
  );
}

function RodapeCarrinho({
  total,
  faltaParaMinimo,
  minimo,
  status,
}: {
  total: number;
  faltaParaMinimo: number;
  minimo: number;
  status: StatusLoja | null;
}) {
  const fechada = status !== null && !status.aberta;
  let bloqueio: string | null = null;
  if (fechada) {
    bloqueio = status.abreEm
      ? `A loja está fechada. Abre ${status.abreEm}.`
      : "A loja está fechada no momento.";
  } else if (faltaParaMinimo > 0) {
    bloqueio = `Faltam ${formatarReais(faltaParaMinimo)} para o pedido mínimo de ${formatarReais(minimo)}.`;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-lg font-semibold">
        <span>Subtotal</span>
        <span>{formatarReais(total)}</span>
      </div>
      {bloqueio && <p className="rounded-xl bg-zinc-100 px-3 py-2 text-sm text-zinc-700">{bloqueio}</p>}
      <button
        type="button"
        disabled
        className="h-12 w-full rounded-xl bg-emerald-600 font-medium text-white disabled:bg-zinc-300"
      >
        Continuar
      </button>
      <p className="text-center text-xs text-zinc-500">
        Entrega, pagamento e envio pelo WhatsApp entram na Fase 3.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------

function itemDisponivel(item: Item): boolean {
  return !item.esgotado && gruposAtendiveis(item.grupos_opcoes);
}

function montarCatalogo(categorias: Categoria[]): Map<string, ItemNoCatalogo> {
  const catalogo = new Map<string, ItemNoCatalogo>();
  for (const categoria of categorias) {
    for (const item of categoria.itens) {
      catalogo.set(item.id, {
        nome: item.nome,
        precoBaseCentavos: item.preco_centavos,
        disponivel: !item.esgotado,
        opcoes: new Map(
          item.grupos_opcoes.flatMap((g) =>
            g.opcoes.map((o) => [o.id, { nome: o.nome, precoExtraCentavos: o.preco_extra_centavos, disponivel: !o.esgotado }] as const),
          ),
        ),
      });
    }
  }
  return catalogo;
}

const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Busca no nome, na descrição e nas opções do item (RF-05). */
function filtrar(categorias: Categoria[], busca: string): Categoria[] {
  const termo = normalizar(busca.trim());
  if (!termo) return categorias;
  return categorias
    .map((categoria) => ({
      ...categoria,
      itens: categoria.itens.filter((item) =>
        normalizar(
          [item.nome, item.descricao, ...item.grupos_opcoes.flatMap((g) => g.opcoes.map((o) => o.nome))].join(" "),
        ).includes(termo),
      ),
    }))
    .filter((categoria) => categoria.itens.length > 0);
}

// ---------------------------------------------------------------------------
// Relógio: o status depende da hora do cliente, então só é calculado no navegador.

function assinarMinuto(aviso: () => void) {
  const id = window.setInterval(aviso, 15_000);
  return () => window.clearInterval(id);
}

function useStatusLoja(loja: Cardapio["loja"]): StatusLoja | null {
  const minuto = useSyncExternalStore(
    assinarMinuto,
    () => Math.floor(Date.now() / 60_000),
    () => null,
  );
  return useMemo(() => (minuto === null ? null : statusDaLoja(loja, new Date(minuto * 60_000))), [loja, minuto]);
}
