"use client";

import { useState, useTransition, type ReactNode } from "react";
import { formatarReais } from "@/lib/dinheiro";
import type { LinhaCarrinho } from "@/lib/carrinho/carrinho";
import { LIMITES } from "@/lib/pedido/calcular";
import type { EntradaPedido, TipoPedido } from "@/lib/pedido/tipos";
import type { Cardapio, FormaPagamento } from "@/lib/tipos";
import { reiniciarTempo, segundosDesdeInicio } from "@/lib/piloto/visita";
import { enviarPedido, type RespostaPedido } from "../actions";

const CHAVE_CLIENTE = "cliente:dados";

type DadosSalvos = {
  nome: string;
  rua: string;
  numero: string;
  complemento: string;
  referencia: string;
  bairroNome: string;
};

const NOMES_PAGAMENTO: Record<FormaPagamento, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  cartao: "Cartão",
};

/** Formulário de finalização. Só é montado depois de um toque, então pode ler o localStorage. */
export function ConteudoCheckout({
  cardapio,
  linhas,
  subtotalCentavos,
  mesa,
  aoEnviar,
  aoCarrinhoDesatualizado,
}: {
  cardapio: Cardapio;
  linhas: LinhaCarrinho[];
  subtotalCentavos: number;
  mesa: string | null;
  aoEnviar: (resposta: Extract<RespostaPedido, { ok: true }>) => void;
  aoCarrinhoDesatualizado: (resposta: Extract<RespostaPedido, { tipo: "carrinho" }>) => void;
}) {
  const { loja, bairros } = cardapio;
  const [salvos] = useState(lerDadosSalvos);

  const tiposPossiveis: TipoPedido[] = mesa ? ["mesa"] : bairros.length > 0 ? ["entrega", "retirada"] : ["retirada"];
  const [tipo, setTipo] = useState<TipoPedido>(tiposPossiveis[0]);
  const [nome, setNome] = useState(salvos?.nome ?? "");
  const [rua, setRua] = useState(salvos?.rua ?? "");
  const [numero, setNumero] = useState(salvos?.numero ?? "");
  const [complemento, setComplemento] = useState(salvos?.complemento ?? "");
  const [referencia, setReferencia] = useState(salvos?.referencia ?? "");
  const [bairroId, setBairroId] = useState(bairros.find((b) => b.nome === salvos?.bairroNome)?.id ?? "");
  const [pagamento, setPagamento] = useState<FormaPagamento | "">(
    loja.formas_pagamento.length === 1 ? loja.formas_pagamento[0] : "",
  );
  const [troco, setTroco] = useState("");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, iniciarEnvio] = useTransition();

  const bairro = bairros.find((b) => b.id === bairroId);
  const taxa = tipo === "entrega" ? (bairro?.taxa_centavos ?? 0) : 0;
  const total = subtotalCentavos + taxa;

  function validar(): Record<string, string> {
    const e: Record<string, string> = {};
    if (nome.trim().length < 2) e.nome = "Informe seu nome.";
    if (tipo === "entrega") {
      if (!rua.trim()) e.rua = "Informe a rua.";
      if (!numero.trim()) e.numero = "Informe o número.";
      if (!bairro) e.bairro = "Escolha o bairro.";
    }
    if (!pagamento) e.pagamento = "Escolha a forma de pagamento.";
    if (pagamento === "dinheiro" && troco.trim()) {
      const centavos = paraCentavos(troco);
      if (centavos === null) e.troco = "Valor inválido.";
      else if (centavos < total) e.troco = `Precisa ser pelo menos ${formatarReais(total)}.`;
    }
    return e;
  }

  function enviar() {
    const encontrados = validar();
    setErros(encontrados);
    setErroGeral(null);
    if (Object.keys(encontrados).length > 0) {
      document.getElementById(`campo-${Object.keys(encontrados)[0]}`)?.focus();
      return;
    }

    const entrada: EntradaPedido = {
      tipo,
      mesa: tipo === "mesa" ? mesa : null,
      cliente: nome.trim(),
      endereco: tipo === "entrega" ? { rua, numero, complemento, referencia, bairroId } : null,
      pagamento: pagamento as FormaPagamento,
      trocoParaCentavos: pagamento === "dinheiro" && troco.trim() ? paraCentavos(troco) : null,
      linhas: linhas.map((l) => ({
        itemId: l.itemId,
        opcaoIds: l.opcoes.map((o) => o.opcaoId),
        quantidade: l.quantidade,
        observacao: l.observacao,
      })),
      totalEsperadoCentavos: total,
      duracaoSegundos: segundosDesdeInicio(loja.slug),
    };

    iniciarEnvio(async () => {
      let resposta: RespostaPedido;
      try {
        resposta = await enviarPedido(loja.slug, entrada);
      } catch {
        setErroGeral("Sem conexão com a loja. Confira a internet e tente de novo.");
        return;
      }
      if (resposta.ok) {
        reiniciarTempo(loja.slug);
        salvarDados({ nome: nome.trim(), rua, numero, complemento, referencia, bairroNome: bairro?.nome ?? salvos?.bairroNome ?? "" });
        aoEnviar(resposta);
      } else if (resposta.tipo === "carrinho") {
        aoCarrinhoDesatualizado(resposta);
      } else {
        setErroGeral(resposta.mensagem);
      }
    });
  }

  return (
    <form
      noValidate
      onSubmit={(evento) => {
        evento.preventDefault();
        enviar();
      }}
    >
      <div className="space-y-6 px-5 py-4">
        {/* Tipo de pedido (RF-15) */}
        {mesa ? (
          <p className="rounded-2xl bg-emerald-50 px-4 py-3 font-medium text-emerald-900">Pedido para a Mesa {mesa}</p>
        ) : (
          tiposPossiveis.length > 1 && (
            <div role="radiogroup" aria-label="Tipo de pedido" className="grid grid-cols-2 gap-2 rounded-2xl bg-zinc-100 p-1">
              {tiposPossiveis.map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={tipo === t}
                  onClick={() => setTipo(t)}
                  className={`h-11 rounded-xl font-medium ${tipo === t ? "bg-white shadow-sm" : "text-zinc-600"}`}
                >
                  {t === "entrega" ? "Entrega" : "Retirada"}
                </button>
              ))}
            </div>
          )
        )}

        <Campo id="nome" rotulo="Seu nome" erro={erros.nome}>
          <input
            id="campo-nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            maxLength={LIMITES.cliente}
            autoComplete="name"
            className={estiloCampo(erros.nome)}
          />
        </Campo>

        {/* Endereço (RF-16) */}
        {tipo === "entrega" && (
          <fieldset className="space-y-4">
            <legend className="mb-3 font-semibold">Endereço de entrega</legend>
            <Campo id="bairro" rotulo="Bairro" erro={erros.bairro}>
              <select
                id="campo-bairro"
                value={bairroId}
                onChange={(e) => setBairroId(e.target.value)}
                className={estiloCampo(erros.bairro)}
              >
                <option value="">Escolha o bairro</option>
                {bairros.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.nome} · entrega {formatarReais(b.taxa_centavos)}
                  </option>
                ))}
              </select>
            </Campo>
            <div className="grid grid-cols-[1fr_6.5rem] gap-3">
              <Campo id="rua" rotulo="Rua" erro={erros.rua}>
                <input id="campo-rua" value={rua} onChange={(e) => setRua(e.target.value)} maxLength={LIMITES.rua} autoComplete="address-line1" className={estiloCampo(erros.rua)} />
              </Campo>
              <Campo id="numero" rotulo="Número" erro={erros.numero}>
                <input id="campo-numero" value={numero} onChange={(e) => setNumero(e.target.value)} maxLength={LIMITES.numero} inputMode="numeric" className={estiloCampo(erros.numero)} />
              </Campo>
            </div>
            <Campo id="complemento" rotulo="Complemento (opcional)">
              <input id="campo-complemento" value={complemento} onChange={(e) => setComplemento(e.target.value)} maxLength={LIMITES.complemento} placeholder="Apto, bloco, casa" autoComplete="address-line2" className={estiloCampo()} />
            </Campo>
            <Campo id="referencia" rotulo="Ponto de referência (opcional)">
              <input id="campo-referencia" value={referencia} onChange={(e) => setReferencia(e.target.value)} maxLength={LIMITES.referencia} className={estiloCampo()} />
            </Campo>
          </fieldset>
        )}

        {/* Pagamento (RF-17) */}
        <fieldset>
          <legend className="mb-3 font-semibold">Pagamento</legend>
          {erros.pagamento && <p className="mb-2 text-sm text-red-600" role="alert">{erros.pagamento}</p>}
          <div id="campo-pagamento" tabIndex={-1} className="divide-y divide-zinc-100 rounded-2xl border border-zinc-200">
            {loja.formas_pagamento.map((forma) => (
              <label key={forma} className="flex min-h-12 cursor-pointer items-center gap-3 px-4">
                <input
                  type="radio"
                  name="pagamento"
                  checked={pagamento === forma}
                  onChange={() => setPagamento(forma)}
                  className="size-5 accent-emerald-600"
                />
                <span>{forma === "cartao" && tipo === "entrega" ? "Cartão na entrega" : NOMES_PAGAMENTO[forma]}</span>
              </label>
            ))}
          </div>
          {pagamento === "pix" && loja.chave_pix && (
            <p className="mt-2 text-sm text-zinc-600">Ao finalizar, você recebe o Pix copia e cola com o valor do pedido.</p>
          )}
          {pagamento === "dinheiro" && (
            <div className="mt-3">
              <Campo id="troco" rotulo="Troco para quanto? (opcional)" erro={erros.troco}>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-zinc-500">R$</span>
                  <input
                    id="campo-troco"
                    value={troco}
                    onChange={(e) => setTroco(e.target.value.replace(/[^\d,.]/g, ""))}
                    inputMode="decimal"
                    placeholder="Deixe vazio se não precisar"
                    className={`${estiloCampo(erros.troco)} pl-11`}
                  />
                </div>
              </Campo>
            </div>
          )}
        </fieldset>

        {/* Resumo (RF-18) */}
        <dl className="space-y-1.5 rounded-2xl bg-zinc-50 p-4 text-sm">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{formatarReais(subtotalCentavos)}</dd>
          </div>
          {tipo === "entrega" && (
            <div className="flex justify-between">
              <dt>Entrega{bairro ? ` (${bairro.nome})` : ""}</dt>
              <dd>{bairro ? formatarReais(taxa) : "escolha o bairro"}</dd>
            </div>
          )}
          <div className="flex justify-between pt-1 text-base font-semibold">
            <dt>Total</dt>
            <dd>{formatarReais(total)}</dd>
          </div>
        </dl>

        <p className="text-xs text-zinc-500">
          Seus dados vão só para a loja.{" "}
          <a href="/privacidade" target="_blank" className="underline">Privacidade</a>
        </p>

        {erroGeral && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{erroGeral}</p>
        )}
      </div>

      <div className="sticky bottom-0 border-t border-zinc-100 bg-white p-4">
        <button
          type="submit"
          disabled={enviando}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {enviando ? "Registrando pedido…" : `Enviar pedido pelo WhatsApp · ${formatarReais(total)}`}
        </button>
      </div>
    </form>
  );
}

function Campo({ id, rotulo, erro, children }: { id: string; rotulo: string; erro?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={`campo-${id}`} className="mb-1.5 block text-sm font-medium">{rotulo}</label>
      {children}
      {erro && <p className="mt-1 text-sm text-red-600" role="alert">{erro}</p>}
    </div>
  );
}

function estiloCampo(erro?: string) {
  return `h-12 w-full rounded-xl border bg-white px-4 text-base outline-none focus:ring-2 ${
    erro ? "border-red-400 focus:ring-red-500/20" : "border-zinc-300 focus:border-emerald-600 focus:ring-emerald-600/20"
  }`;
}

/** "100", "100,00", "1.000,50" → centavos */
export function paraCentavos(texto: string): number | null {
  const limpo = texto.trim().replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) return null;
  return Math.round(Number(limpo) * 100);
}

// Nome e endereço lembrados no aparelho para o próximo pedido (RF-21).
function lerDadosSalvos(): DadosSalvos | null {
  try {
    const dados = JSON.parse(window.localStorage.getItem(CHAVE_CLIENTE) ?? "null");
    return dados && typeof dados.nome === "string" ? (dados as DadosSalvos) : null;
  } catch {
    return null;
  }
}

function salvarDados(dados: DadosSalvos) {
  try {
    window.localStorage.setItem(CHAVE_CLIENTE, JSON.stringify(dados));
  } catch {
    // Sem armazenamento: só não lembra no próximo pedido.
  }
}
