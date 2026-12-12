import Link from "next/link";
import { Suspense } from "react";
import { obterLojaAtual } from "@/lib/painel/sessao";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { MetricasPiloto } from "./_componentes/metricas-piloto";

export default function PaginaPainel() {
  return (
    <Suspense fallback={<ResumoCarregando />}>
      <Resumo />
    </Suspense>
  );
}

async function Resumo() {
  const loja = await obterLojaAtual();

  if (!loja) {
    return (
      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <h1 className="text-lg font-semibold">Sua conta ainda não está ligada a uma loja</h1>
        <p className="mt-2 text-sm text-zinc-700">
          Peça para quem configurou o sistema rodar{" "}
          <code className="rounded bg-white px-1">npm run criar-dono</code> com o seu e-mail.
        </p>
      </section>
    );
  }

  // A RLS garante que as contagens são só da loja deste usuário.
  const supabase = await criarClienteServidor();
  const contar = (tabela: "categorias" | "itens") =>
    supabase.from(tabela).select("id", { count: "exact", head: true }).eq("loja_id", loja.id);

  const [categorias, itens, esgotados] = await Promise.all([
    contar("categorias"),
    contar("itens"),
    contar("itens").eq("esgotado", true),
  ]);

  const numeros = [
    { rotulo: "Categorias", valor: categorias.count ?? 0 },
    { rotulo: "Itens", valor: itens.count ?? 0 },
    { rotulo: "Esgotados", valor: esgotados.count ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <section className="space-y-1">
        <p className="text-sm text-zinc-500">Loja</p>
        <h1 className="text-2xl font-semibold tracking-tight">{loja.nome}</h1>
        <Link href={`/${loja.slug}`} className="text-sm text-emerald-700 hover:underline">
          Ver cardápio público: /{loja.slug}
        </Link>
      </section>

      <dl className="grid grid-cols-3 gap-3">
        {numeros.map((numero) => (
          <div key={numero.rotulo} className="rounded-2xl border border-zinc-200 bg-white p-4">
            <dt className="text-sm text-zinc-500">{numero.rotulo}</dt>
            <dd className="mt-1 text-2xl font-semibold">{numero.valor}</dd>
          </div>
        ))}
      </dl>

      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-zinc-200" />}>
        <MetricasPiloto lojaId={loja.id} />
      </Suspense>

      <nav aria-label="Atalhos" className="grid gap-3 sm:grid-cols-2">
        {[
          { href: "/painel/pedidos", titulo: "Pedidos", texto: "Pedidos de hoje e dos dias anteriores" },
          { href: "/painel/cardapio", titulo: "Cardápio", texto: "Preços, esgotados, itens e fotos" },
          { href: "/painel/loja", titulo: "Loja", texto: "Horário, WhatsApp, bairros e taxas" },
          { href: "/painel/qr", titulo: "QR code", texto: "Imprimir para balcão e mesas" },
        ].map((atalho) => (
          <Link key={atalho.href} href={atalho.href} className="rounded-2xl border border-zinc-200 bg-white p-4 hover:border-emerald-600">
            <p className="font-semibold">{atalho.titulo}</p>
            <p className="mt-1 text-sm text-zinc-600">{atalho.texto}</p>
          </Link>
        ))}
      </nav>
    </div>
  );
}

function ResumoCarregando() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-16 w-64 animate-pulse rounded-xl bg-zinc-200" />
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-2xl bg-zinc-200" />
        ))}
      </div>
    </div>
  );
}
