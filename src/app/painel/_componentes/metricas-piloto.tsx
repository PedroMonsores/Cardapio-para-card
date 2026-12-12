import { connection } from "next/server";
import { formatarReais } from "@/lib/dinheiro";
import { carregarDadosDeMetricas } from "@/lib/painel/dados";
import { calcularMetricas, formatarDuracao, inicioDaJanela, type Metricas } from "@/lib/piloto/metricas";

/** Métricas do PRD para acompanhar o piloto: últimos 7 e 30 dias. */
export async function MetricasPiloto({ lojaId }: { lojaId: string }) {
  await connection(); // usa a data de hoje: calculado na hora, nunca pré-renderizado
  const agora = new Date();
  const desde30 = inicioDaJanela(30, agora);
  const desde7 = inicioDaJanela(7, agora);
  const { pedidos, visitas } = await carregarDadosDeMetricas(lojaId, desde30);

  const limite7 = new Date(`${desde7}T00:00:00-03:00`).getTime();
  const janelas: { titulo: string; m: Metricas }[] = [
    {
      titulo: "Últimos 7 dias",
      m: calcularMetricas(
        pedidos.filter((p) => new Date(p.criado_em).getTime() >= limite7),
        visitas.filter((v) => v.dia >= desde7),
      ),
    },
    { titulo: "Últimos 30 dias", m: calcularMetricas(pedidos, visitas) },
  ];

  return <PainelMetricas janelas={janelas} />;
}

/** Parte visual das métricas, separada da leitura de dados (também usada nas capturas da vitrine). */
export function PainelMetricas({ janelas }: { janelas: { titulo: string; m: Metricas }[] }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold">Como o cardápio está indo</h2>
        <p className="text-sm text-zinc-600">
          Pedidos gerados no cardápio. O cliente ainda pode desistir no WhatsApp, então compare com os pedidos que chegaram.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {janelas.map(({ titulo, m }) => (
          <div key={titulo} className="rounded-2xl border border-zinc-200 bg-white p-4">
            <h3 className="text-sm font-medium text-zinc-500">{titulo}</h3>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
              <Numero rotulo="Visitas" valor={String(m.visitas)} />
              <Numero rotulo="Pedidos gerados" valor={String(m.pedidos)} />
              <Numero rotulo="Conversão" valor={m.conversao === null ? "—" : `${(m.conversao * 100).toFixed(1).replace(".", ",")}%`} />
              <Numero rotulo="Ticket médio" valor={m.ticketMedioCentavos === null ? "—" : formatarReais(m.ticketMedioCentavos)} />
              <Numero rotulo="Total em pedidos" valor={formatarReais(m.faturamentoCentavos)} />
              <Numero
                rotulo="Tempo até o pedido"
                valor={m.medianaSegundos === null ? "—" : formatarDuracao(m.medianaSegundos)}
                nota="mediana · meta: até 2 min"
                alerta={m.medianaSegundos !== null && m.medianaSegundos > 120}
              />
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}

function Numero({ rotulo, valor, nota, alerta = false }: { rotulo: string; valor: string; nota?: string; alerta?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-zinc-500">{rotulo}</dt>
      <dd className={`text-xl font-semibold tabular-nums ${alerta ? "text-amber-700" : ""}`}>{valor}</dd>
      {nota && <dd className="text-xs text-zinc-500">{nota}</dd>}
    </div>
  );
}
