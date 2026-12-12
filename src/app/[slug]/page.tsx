import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { buscarCardapio, listarSlugs } from "@/lib/cardapio";
import { formatarReais } from "@/lib/dinheiro";

// Com Cache Components, a lista precisa ter ao menos um slug.
// Lojas novas são renderizadas na primeira visita e ficam em cache.
export async function generateStaticParams() {
  const slugs = await listarSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const cardapio = await buscarCardapio(slug);
  // A página é enviada em streaming, então o status pode sair 200: o noindex evita indexar.
  if (!cardapio) return { title: "Loja não encontrada", robots: { index: false } };

  const { loja } = cardapio;
  return {
    title: { absolute: `${loja.nome} · Cardápio` },
    description: `Veja o cardápio de ${loja.nome} e faça seu pedido pelo WhatsApp.`,
    openGraph: {
      title: loja.nome,
      description: "Cardápio e pedidos pelo WhatsApp",
      images: loja.logo_url ? [loja.logo_url] : undefined,
    },
  };
}

export default function PaginaDaLoja({ params }: PageProps<"/[slug]">) {
  // params é lido dentro do Suspense, para lojas fora do build servirem o shell na hora.
  return (
    <Suspense fallback={<CardapioCarregando />}>
      <ConteudoDaLoja params={params} />
    </Suspense>
  );
}

async function ConteudoDaLoja({ params }: Pick<PageProps<"/[slug]">, "params">) {
  const { slug } = await params;
  const cardapio = await buscarCardapio(slug);
  if (!cardapio) notFound();

  const { loja, categorias } = cardapio;

  // Fase 1: lista simples para validar dados, RLS e rotas por loja.
  // A interface do cardápio e o carrinho chegam na Fase 2.
  return (
    <main className="mx-auto w-full max-w-md px-4 pb-16">
      <header className="py-6">
        <h1 className="text-2xl font-semibold tracking-tight">{loja.nome}</h1>
      </header>

      <div className="space-y-8">
        {categorias.map((categoria) => (
          <section key={categoria.id} aria-labelledby={`cat-${categoria.id}`}>
            <h2 id={`cat-${categoria.id}`} className="mb-3 text-lg font-semibold">
              {categoria.nome}
            </h2>
            <ul className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200">
              {categoria.itens.map((item) => (
                <li
                  key={item.id}
                  className={`flex items-start justify-between gap-4 p-4 ${item.esgotado ? "opacity-50" : ""}`}
                >
                  <div className="min-w-0">
                    <p className="font-medium">{item.nome}</p>
                    {item.descricao && (
                      <p className="mt-1 text-sm text-zinc-600">{item.descricao}</p>
                    )}
                  </div>
                  <div className="shrink-0 text-right">
                    {item.esgotado ? (
                      <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-xs font-medium">
                        Esgotado
                      </span>
                    ) : (
                      <span className="font-medium">
                        {item.grupos_opcoes.some((g) => g.minimo > 0) ? "a partir de " : ""}
                        {formatarReais(item.preco_centavos)}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}

function CardapioCarregando() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-6" aria-busy="true">
      <div className="mb-6 h-8 w-48 animate-pulse rounded-lg bg-zinc-200" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="mb-3 h-20 animate-pulse rounded-2xl bg-zinc-100" />
      ))}
    </main>
  );
}
