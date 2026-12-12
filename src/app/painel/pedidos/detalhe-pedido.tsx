import { formatarReais } from "@/lib/dinheiro";
import type { PedidoDoPainel } from "@/lib/painel/dados";

const PAGAMENTO = { pix: "Pix", dinheiro: "Dinheiro", cartao: "Cartão" } as const;

export const formatarNumero = (numero: number) => `#${String(numero).padStart(4, "0")}`;

export function formatarHora(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Maceio", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function descreverTipo(p: Pick<PedidoDoPainel, "tipo" | "mesa">) {
  return p.tipo === "entrega" ? "Entrega" : p.tipo === "retirada" ? "Retirada" : `Mesa ${p.mesa}`;
}

/** Itens, endereço e pagamento do pedido como foi gravado (cópia feita no momento do pedido). */
export function DetalhePedido({ pedido }: { pedido: PedidoDoPainel }) {
  return (
    <div className="space-y-4 text-sm">
      <ul className="space-y-2">
        {pedido.itens.map((item, i) => (
          <li key={i} className="flex justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium">
                {item.quantidade}x {item.nome}
              </p>
              {item.opcoes.length > 0 && <p className="text-zinc-600">{item.opcoes.map((o) => o.nome).join(", ")}</p>}
              {item.observacao && <p className="text-zinc-500">Obs.: {item.observacao}</p>}
            </div>
            <span className="shrink-0 tabular-nums">{formatarReais(item.total_centavos)}</span>
          </li>
        ))}
      </ul>

      <dl className="space-y-1 border-t border-zinc-100 pt-3">
        {pedido.tipo === "entrega" && (
          <>
            <Linha rotulo="Subtotal" valor={formatarReais(pedido.subtotal_centavos)} />
            <Linha rotulo={`Entrega (${pedido.bairro_nome})`} valor={formatarReais(pedido.taxa_centavos)} />
          </>
        )}
        <Linha rotulo="Total" valor={formatarReais(pedido.total_centavos)} forte />
      </dl>

      <dl className="space-y-1 border-t border-zinc-100 pt-3">
        <Linha rotulo="Cliente" valor={pedido.cliente_nome} />
        {pedido.endereco && (
          <Linha
            rotulo="Endereço"
            valor={`${[pedido.endereco.rua, pedido.endereco.numero, pedido.endereco.complemento].filter(Boolean).join(", ")} – ${pedido.bairro_nome}`}
          />
        )}
        {pedido.endereco?.referencia && <Linha rotulo="Referência" valor={pedido.endereco.referencia} />}
        <Linha
          rotulo="Pagamento"
          valor={
            pedido.pagamento === "dinheiro" && pedido.troco_para_centavos !== null
              ? `Dinheiro, troco para ${formatarReais(pedido.troco_para_centavos)}`
              : PAGAMENTO[pedido.pagamento]
          }
        />
      </dl>
      {pedido.anonimizado_em && <p className="text-xs text-zinc-500">Dados do cliente apagados por tempo de guarda (LGPD).</p>}
    </div>
  );
}

function Linha({ rotulo, valor, forte = false }: { rotulo: string; valor: string; forte?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${forte ? "text-base font-semibold" : ""}`}>
      <dt className="text-zinc-500">{rotulo}</dt>
      <dd className="text-right">{valor}</dd>
    </div>
  );
}
