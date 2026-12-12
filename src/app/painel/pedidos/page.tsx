import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { formatarReais } from "@/lib/dinheiro";
import { carregarPedidosDoDia } from "@/lib/painel/dados";
import { obterLojaAtual } from "@/lib/painel/sessao";
import { inicioDaJanela } from "@/lib/piloto/metricas";
import { Carregando, SemLoja } from "../_componentes/estados";
import { AtualizarSozinho } from "./atualizar-sozinho";
import { DetalhePedido, descreverTipo, formatarHora, formatarNumero } from "./detalhe-pedido";

export const metadata: Metadata = { title: "Pedidos" };

export default function PaginaPedidos(props: PageProps<"/painel/pedidos">) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo {...props} />
    </Suspense>
  );
}

const somarDias = (dia: string, n: number) => {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

async function Conteudo({ searchParams }: PageProps<"/painel/pedidos">) {
  await connection(); // "hoje" depende da hora da requisição
  const [busca, loja] = await Promise.all([searchParams, obterLojaAtual()]);
  if (!loja) return <SemLoja />;

  const hoje = inicioDaJanela(1, new Date());
  const diaPedido = typeof busca.dia === "string" && /^\d{4}-\d{2}-\d{2}$/.test(busca.dia) ? busca.dia : hoje;
  const dia = diaPedido > hoje ? hoje : diaPedido;
  const pedidos = await carregarPedidosDoDia(loja.id, dia);
  const total = pedidos.reduce((s, p) => s + p.total_centavos, 0);
  const rotuloDia =
    dia === hoje
      ? "Hoje"
      : new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(`${dia}T12:00:00Z`));

  return (
    <div className="space-y-5">
      {dia === hoje && <AtualizarSozinho />}
      <h1 className="text-2xl font-semibold tracking-tight">Pedidos</h1>

      <nav aria-label="Dia" className="flex items-center justify-between gap-2 rounded-2xl border border-zinc-200 bg-white p-2">
        <Link href={`/painel/pedidos?dia=${somarDias(dia, -1)}`} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-zinc-100" aria-label="Dia anterior">
          ←
        </Link>
        <div className="text-center">
          <p className="font-medium first-letter:uppercase">{rotuloDia}</p>
          <p className="text-xs text-zinc-500">
            {pedidos.length} {pedidos.length === 1 ? "pedido" : "pedidos"} · {formatarReais(total)}
          </p>
        </div>
        {dia < hoje ? (
          <Link href={`/painel/pedidos?dia=${somarDias(dia, 1)}`} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-zinc-100" aria-label="Próximo dia">
            →
          </Link>
        ) : (
          <span className="h-10 w-10" />
        )}
      </nav>

      {dia === hoje && <p className="text-xs text-zinc-500">A lista se atualiza sozinha a cada 30 segundos.</p>}

      {pedidos.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-zinc-500">Nenhum pedido neste dia.</p>
      ) : (
        <ul className="space-y-3">
          {pedidos.map((p) => (
            <li key={p.id}>
              <details className="group rounded-2xl border border-zinc-200 bg-white">
                <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
                  <span className="font-semibold tabular-nums">{formatarNumero(p.numero)}</span>
                  <span className="text-sm text-zinc-500">{formatarHora(p.criado_em)}</span>
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium">{descreverTipo(p)}</span>
                  <span className="min-w-0 flex-1 truncate text-sm">{p.cliente_nome}</span>
                  <span className="font-medium tabular-nums">{formatarReais(p.total_centavos)}</span>
                </summary>
                <div className="border-t border-zinc-100 p-4">
                  <DetalhePedido pedido={p} />
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
