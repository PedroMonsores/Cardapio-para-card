import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { buscarCardapio, listarSlugs } from "@/lib/cardapio";
import { CardapioDaLoja } from "./_componentes/cardapio-da-loja";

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
      // Sem logo em PNG/JPG (redes não aceitam SVG), usa a imagem padrão do site.
      images: loja.logo_url && !loja.logo_url.endsWith(".svg") ? [loja.logo_url] : [{ url: "/opengraph-image", width: 1200, height: 630 }],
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

  return <CardapioDaLoja cardapio={cardapio} />;
}

function CardapioCarregando() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6" aria-busy="true">
      <div className="mb-6 h-8 w-48 animate-pulse rounded-lg bg-zinc-200" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="mb-3 h-20 animate-pulse rounded-2xl bg-zinc-100" />
      ))}
    </main>
  );
}
