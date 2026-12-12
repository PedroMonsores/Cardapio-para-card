"use client";

import { useState, useTransition } from "react";
import type { ConfigDaLoja } from "@/lib/painel/dados";
import { centavosParaCampo, reaisParaCentavos } from "@/lib/painel/esquemas";
import { linkWhatsApp } from "@/lib/pedido/mensagem";
import type { FaixaHorario, FormaPagamento } from "@/lib/tipos";
import { CampoFoto } from "../_componentes/campo-foto";
import { salvarBairros, salvarLoja } from "./actions";

const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0]; // a semana começa na segunda
const FORMAS: { valor: FormaPagamento; nome: string }[] = [
  { valor: "pix", nome: "Pix" },
  { valor: "dinheiro", nome: "Dinheiro" },
  { valor: "cartao", nome: "Cartão (maquininha)" },
];

type Dia = { aberto: boolean; abre: string; fecha: string };
type BairroEditavel = { chave: string; id: string | null; nome: string; taxa: string };

/** WhatsApp salvo (5582999999999) para o formato que o dono reconhece: (82) 99999-9999 */
function formatarWhatsApp(numero: string): string {
  const d = numero.replace(/^55/, "");
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : numero;
}

export function FormularioLoja({ loja }: { loja: ConfigDaLoja }) {
  const [nome, setNome] = useState(loja.nome);
  const [logoUrl, setLogoUrl] = useState(loja.logo_url);
  const [whatsapp, setWhatsapp] = useState(formatarWhatsApp(loja.whatsapp));
  const [abertaManual, setAbertaManual] = useState<"horario" | "aberta" | "fechada">(
    loja.aberta_manual === null ? "horario" : loja.aberta_manual ? "aberta" : "fechada",
  );
  const [dias, setDias] = useState<Dia[]>(() =>
    DIAS.map((_, dia) => {
      const faixa = loja.horarios.find((f) => f.dia === dia);
      return faixa ? { aberto: true, abre: faixa.abre, fecha: faixa.fecha } : { aberto: false, abre: "18:00", fecha: "23:00" };
    }),
  );
  const [pedidoMinimo, setPedidoMinimo] = useState(centavosParaCampo(loja.pedido_minimo_centavos));
  const [formas, setFormas] = useState<FormaPagamento[]>(loja.formas_pagamento);
  const [chavePix, setChavePix] = useState(loja.chave_pix ?? "");
  const [cidade, setCidade] = useState(loja.cidade);
  const [bairros, setBairros] = useState<BairroEditavel[]>(
    loja.bairros.map((b) => ({ chave: b.id, id: b.id, nome: b.nome, taxa: centavosParaCampo(b.taxa_centavos) })),
  );
  const [mensagem, setMensagem] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [salvando, iniciar] = useTransition();

  // Faixas além da primeira de cada dia (cadastradas direto no banco) são mantidas.
  const faixasExtras = loja.horarios.filter((f, i, todas) => todas.findIndex((g) => g.dia === f.dia) !== i);

  const mudarDia = (dia: number, mudanca: Partial<Dia>) => setDias((a) => a.map((d, i) => (i === dia ? { ...d, ...mudanca } : d)));

  function salvar() {
    setMensagem(null);
    const minimo = reaisParaCentavos(pedidoMinimo || "0");
    if (minimo === null) return setMensagem({ tipo: "erro", texto: "Pedido mínimo inválido. Use o formato 20,00." });

    const listaBairros: { id: string | null; nome: string; taxaCentavos: number }[] = [];
    for (const b of bairros) {
      const taxa = reaisParaCentavos(b.taxa || "0");
      if (taxa === null) return setMensagem({ tipo: "erro", texto: `Taxa inválida em “${b.nome || "bairro sem nome"}”.` });
      listaBairros.push({ id: b.id, nome: b.nome, taxaCentavos: taxa });
    }

    const horarios: FaixaHorario[] = [
      ...dias.flatMap((d, dia) => (d.aberto ? [{ dia, abre: d.abre, fecha: d.fecha }] : [])),
      ...faixasExtras.filter((f) => dias[f.dia].aberto),
    ];

    iniciar(async () => {
      const r = await salvarLoja({
        nome,
        logoUrl,
        whatsapp,
        pedidoMinimoCentavos: minimo,
        formasPagamento: formas,
        chavePix,
        cidade,
        abertaManual: abertaManual === "horario" ? null : abertaManual === "aberta",
        horarios,
      });
      if (!r.ok) return setMensagem({ tipo: "erro", texto: r.mensagem });
      const rb = await salvarBairros(listaBairros);
      if (!rb.ok) return setMensagem({ tipo: "erro", texto: `Dados salvos, mas os bairros não: ${rb.mensagem}` });
      setMensagem({ tipo: "ok", texto: "Tudo salvo. O cardápio já mostra as mudanças." });
    });
  }

  const numeroParaTeste = `55${whatsapp.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "")}`;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        salvar();
      }}
      className="space-y-6"
    >
      <h1 className="text-2xl font-semibold tracking-tight">Loja</h1>

      <Secao titulo="Dados da loja">
        <Campo rotulo="Nome">
          <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} className={estilo} />
        </Campo>
        <CampoFoto lojaId={loja.id} url={logoUrl} aoMudar={setLogoUrl} rotulo="Logo" formato="aspect-square w-28" ladoMaximo={512} />
        <Campo rotulo="WhatsApp que recebe os pedidos">
          <div className="flex gap-2">
            <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} inputMode="tel" placeholder="(82) 99999-9999" className={estilo} />
            <a
              href={linkWhatsApp(numeroParaTeste, "Teste do cardápio digital: se esta conversa abriu no número certo, os pedidos vão chegar aqui.")}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-12 shrink-0 items-center rounded-xl border border-zinc-300 px-4 text-sm font-medium hover:bg-zinc-50"
            >
              Testar envio
            </a>
          </div>
          <span className="mt-1 block text-xs text-zinc-500">Com DDD. O teste abre o WhatsApp nesse número com uma mensagem de exemplo.</span>
        </Campo>
      </Secao>

      <Secao titulo="Funcionamento">
        <div role="radiogroup" aria-label="Situação da loja" className="grid gap-2 sm:grid-cols-3">
          {(
            [
              ["horario", "Seguir o horário"],
              ["aberta", "Aberta agora"],
              ["fechada", "Fechada agora"],
            ] as const
          ).map(([valor, rotulo]) => (
            <label key={valor} className={`flex h-12 cursor-pointer items-center gap-2 rounded-xl border px-3 ${abertaManual === valor ? "border-emerald-600 bg-emerald-50" : "border-zinc-300"}`}>
              <input type="radio" name="aberta" checked={abertaManual === valor} onChange={() => setAbertaManual(valor)} className="accent-emerald-600" />
              {rotulo}
            </label>
          ))}
        </div>
        <p className="text-xs text-zinc-500">“Aberta agora” e “Fechada agora” ignoram o horário até você voltar para “Seguir o horário”.</p>

        <ul className="divide-y divide-zinc-100">
          {ORDEM_DIAS.map((dia) => (
            <li key={dia} className="flex flex-wrap items-center gap-3 py-2">
              <label className="flex w-28 items-center gap-2">
                <input type="checkbox" checked={dias[dia].aberto} onChange={(e) => mudarDia(dia, { aberto: e.target.checked })} className="size-5 accent-emerald-600" />
                {DIAS[dia]}
              </label>
              {dias[dia].aberto ? (
                <span className="flex items-center gap-2 text-sm">
                  <input type="time" value={dias[dia].abre} onChange={(e) => mudarDia(dia, { abre: e.target.value })} aria-label={`${DIAS[dia]}: abre`} className={`${estilo} h-11 w-28`} />
                  às
                  <input type="time" value={dias[dia].fecha} onChange={(e) => mudarDia(dia, { fecha: e.target.value })} aria-label={`${DIAS[dia]}: fecha`} className={`${estilo} h-11 w-28`} />
                </span>
              ) : (
                <span className="text-sm text-zinc-500">Fechado</span>
              )}
            </li>
          ))}
        </ul>
        <p className="text-xs text-zinc-500">Se fechar depois da meia-noite (ex.: 18:00 às 02:00), o horário continua na madrugada seguinte.</p>
      </Secao>

      <Secao titulo="Pedidos">
        <Campo rotulo="Pedido mínimo">
          <div className="relative max-w-48">
            <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-zinc-500">R$</span>
            <input value={pedidoMinimo} onChange={(e) => setPedidoMinimo(e.target.value.replace(/[^\d,.]/g, ""))} inputMode="decimal" className={`${estilo} pl-11`} />
          </div>
        </Campo>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Formas de pagamento aceitas</legend>
          <div className="flex flex-wrap gap-2">
            {FORMAS.map((forma) => (
              <label key={forma.valor} className={`flex h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 ${formas.includes(forma.valor) ? "border-emerald-600 bg-emerald-50" : "border-zinc-300"}`}>
                <input
                  type="checkbox"
                  checked={formas.includes(forma.valor)}
                  onChange={(e) => setFormas((a) => (e.target.checked ? [...a, forma.valor] : a.filter((f) => f !== forma.valor)))}
                  className="accent-emerald-600"
                />
                {forma.nome}
              </label>
            ))}
          </div>
        </fieldset>
        {formas.includes("pix") && (
          <>
            <Campo rotulo="Chave Pix">
              <input value={chavePix} onChange={(e) => setChavePix(e.target.value)} maxLength={120} className={estilo} />
              <span className="mt-1 block text-xs text-zinc-500">
                O cliente recebe um Pix copia e cola com o valor do pedido. Se a chave for telefone, use +55 e o DDD: +5582999999999.
              </span>
            </Campo>
            <Campo rotulo="Cidade (aparece no Pix)">
              <input value={cidade} onChange={(e) => setCidade(e.target.value)} maxLength={40} className={estilo} />
            </Campo>
          </>
        )}
      </Secao>

      <Secao titulo="Bairros e taxas de entrega">
        <p className="text-sm text-zinc-600">Sem bairros cadastrados, o cardápio só oferece retirada.</p>
        <ul className="space-y-2">
          {bairros.map((b) => (
            <li key={b.chave} className="flex items-center gap-2">
              <input
                value={b.nome}
                onChange={(e) => setBairros((a) => a.map((x) => (x.chave === b.chave ? { ...x, nome: e.target.value } : x)))}
                maxLength={60}
                placeholder="Bairro"
                aria-label="Nome do bairro"
                className={`${estilo} h-11 min-w-0 flex-1`}
              />
              <div className="relative w-28 shrink-0">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-zinc-500">R$</span>
                <input
                  value={b.taxa}
                  onChange={(e) => setBairros((a) => a.map((x) => (x.chave === b.chave ? { ...x, taxa: e.target.value.replace(/[^\d,.]/g, "") } : x)))}
                  inputMode="decimal"
                  aria-label={`Taxa de ${b.nome || "bairro"}`}
                  className={`${estilo} h-11 pl-10`}
                />
              </div>
              <button type="button" aria-label={`Remover ${b.nome || "bairro"}`} onClick={() => setBairros((a) => a.filter((x) => x.chave !== b.chave))} className="grid size-11 place-items-center rounded-xl text-red-600 hover:bg-red-50">
                ×
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setBairros((a) => [...a, { chave: crypto.randomUUID(), id: null, nome: "", taxa: "0,00" }])}
          className="h-11 rounded-xl border border-dashed border-zinc-300 px-4 text-sm font-medium text-zinc-600 hover:bg-zinc-50"
        >
          + Bairro
        </button>
      </Secao>

      {mensagem && (
        <p role={mensagem.tipo === "erro" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm ${mensagem.tipo === "erro" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800"}`}>
          {mensagem.texto}
        </p>
      )}

      <div className="sticky bottom-0 -mx-4 border-t border-zinc-200 bg-zinc-50/95 px-4 py-3 backdrop-blur">
        <button type="submit" disabled={salvando} className="h-12 w-full rounded-xl bg-emerald-700 font-medium text-white hover:bg-emerald-800 disabled:opacity-60">
          {salvando ? "Salvando…" : "Salvar"}
        </button>
      </div>
    </form>
  );
}

const estilo =
  "h-12 w-full rounded-xl border border-zinc-300 bg-white px-4 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20";

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-4">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      {children}
    </section>
  );
}

function Campo({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{rotulo}</span>
      {children}
    </label>
  );
}
