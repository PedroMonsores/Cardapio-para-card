import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { carregarPedido } from "@/lib/painel/dados";
import { obterLojaAtual } from "@/lib/painel/sessao";
import { Carregando, SemLoja } from "../../_componentes/estados";
import { DetalhePedido, descreverTipo, formatarHora, formatarNumero } from "../detalhe-pedido";

export const metadata: Metadata = { title: "Pedido" };

/** Aberta pelo link "Para a loja conferir" da mensagem: mostra o pedido como foi gravado. */
export default function PaginaPedido(props: PageProps<"/painel/pedidos/[numero]">) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo {...props} />
    </Suspense>
  );
}

async function Conteudo({ params }: PageProps<"/painel/pedidos/[numero]">) {
  const [{ numero }, loja] = await Promise.all([params, obterLojaAtual()]);
  if (!loja) return <SemLoja />;
  const n = Number(numero);
  if (!Number.isSafeInteger(n) || n < 1) notFound();
  const pedido = await carregarPedido(loja.id, n);
  if (!pedido) notFound();

  const dia = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Maceio", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(pedido.criado_em));

  return (
    <div className="space-y-4">
      <Link href="/painel/pedidos" className="text-sm text-zinc-600 hover:underline">← Todos os pedidos</Link>
      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-2xl font-semibold tabular-nums">{formatarNumero(pedido.numero)}</h1>
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium">{descreverTipo(pedido)}</span>
          <span className="text-sm text-zinc-500">
            {dia} às {formatarHora(pedido.criado_em)}
          </span>
        </div>
        <p className="mb-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          Este é o pedido como o cliente fez no cardápio. Se a mensagem no WhatsApp estiver diferente, vale o que está aqui.
        </p>
        <DetalhePedido pedido={pedido} />
      </div>
    </div>
  );
}
