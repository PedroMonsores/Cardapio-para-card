import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { supabaseConfigurado } from "@/lib/supabase/config";
import cardapio from "../../docs/vitrine/cliente-1-cardapio.webp";
import item from "../../docs/vitrine/cliente-2-item.webp";
import carrinho from "../../docs/vitrine/cliente-3-carrinho.webp";
import checkout from "../../docs/vitrine/cliente-4-checkout.webp";
import pix from "../../docs/vitrine/cliente-5-pix.webp";
import painelCardapio from "../../docs/vitrine/painel-cardapio.webp";
import painelItem from "../../docs/vitrine/painel-item.webp";
import painelLoja from "../../docs/vitrine/painel-loja.webp";
import painelMetricas from "../../docs/vitrine/painel-metricas.webp";
import painelPedidos from "../../docs/vitrine/painel-pedidos.webp";
import painelQr from "../../docs/vitrine/painel-qr.webp";

const REPOSITORIO = "https://github.com/PedroMonsores/Cardapio-para-card";

const TELAS_CLIENTE: [StaticImageData, string][] = [
  [cardapio, "Cardápio com categorias, busca e status de aberto"],
  [item, "Tamanho obrigatório e adicionais com preço na hora"],
  [carrinho, "Carrinho salvo no celular"],
  [checkout, "Entrega por bairro, retirada ou mesa"],
  [pix, "Pix copia e cola com o valor e envio pelo WhatsApp"],
];

const TELAS_PAINEL: [StaticImageData, string][] = [
  [painelMetricas, "Visitas, conversão e tempo até o pedido"],
  [painelPedidos, "Pedidos do dia, para conferir a mensagem"],
  [painelCardapio, "Preço e esgotado com um toque"],
  [painelItem, "Item com foto e grupos de opções"],
  [painelLoja, "Horário, WhatsApp, pagamentos e bairros"],
  [painelQr, "QR do balcão e PDF das mesas"],
];

export default function Inicio() {
  const comPainel = supabaseConfigurado();

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-12 sm:py-16">
      <section className="max-w-2xl space-y-5">
        <p className="text-sm font-medium text-emerald-700">Projeto de portfólio · Maceió</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Cardápio digital com pedido pelo WhatsApp</h1>
        <p className="text-lg text-zinc-600">
          Para restaurantes, lanchonetes, açaiterias e hamburguerias. O cliente monta o pedido no celular e envia pronto
          para o WhatsApp da loja, com itens, total e endereço. Sem app e sem comissão por pedido.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/demo" className="rounded-xl bg-emerald-700 px-5 py-3 text-center font-medium text-white hover:bg-emerald-800">
            Abrir a loja de demonstração
          </Link>
          <Link href="/demo?mesa=7" className="rounded-xl border border-zinc-300 px-5 py-3 text-center font-medium hover:bg-zinc-50">
            Pedir como se estivesse na mesa 7
          </Link>
          {comPainel && (
            <Link href="/painel" className="rounded-xl border border-zinc-300 px-5 py-3 text-center font-medium hover:bg-zinc-50">
              Entrar no painel
            </Link>
          )}
        </div>
        <p className="text-sm text-zinc-500">
          Na demonstração, o pedido abre o WhatsApp para um número fictício e não é gravado.{" "}
          <a href={REPOSITORIO} className="text-emerald-700 underline underline-offset-2 hover:text-emerald-900">Código no GitHub</a>
        </p>
      </section>

      <Galeria titulo="Como o cliente pede" telas={TELAS_CLIENTE} />

      <div id="painel" className="scroll-mt-8">
        <Galeria
          titulo="Painel do dono"
          descricao="O painel exige login e não fica aberto na vitrine. As telas abaixo usam dados de exemplo."
          telas={TELAS_PAINEL}
          colunas="lg:grid-cols-6"
        />
      </div>

      <section className="mt-16 max-w-2xl space-y-4">
        <h2 className="text-xl font-semibold">Como foi feito</h2>
        <ul className="list-disc space-y-2 pl-5 text-zinc-700">
          <li>Next.js 16 com TypeScript e Tailwind CSS; cardápio em cache por loja, atualizado na hora quando o dono salva.</li>
          <li>Supabase (Postgres, Auth, Storage) com várias lojas no mesmo banco, separadas por Row Level Security.</li>
          <li>O servidor recalcula todos os preços antes de registrar o pedido: preço alterado no navegador não passa.</li>
          <li>Pix copia e cola no padrão BR Code do Banco Central, testado contra o exemplo oficial.</li>
          <li>Carrinho e cálculo de preços em funções puras, prontos para reaproveitar numa loja virtual.</li>
          <li>Testes com Vitest para preços, carrinho, horários, pedido, mensagem, Pix, painel e PDF.</li>
        </ul>
      </section>

      <footer className="mt-16 border-t border-zinc-200 pt-6 text-sm text-zinc-500">
        <Link href="/privacidade" className="hover:underline">Privacidade</Link>
      </footer>
    </main>
  );
}

function Galeria({
  titulo,
  descricao,
  telas,
  colunas = "lg:grid-cols-5",
}: {
  titulo: string;
  descricao?: string;
  telas: [StaticImageData, string][];
  colunas?: string;
}) {
  return (
    <section className="mt-16 space-y-5">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold">{titulo}</h2>
        {descricao && <p className="text-zinc-600">{descricao}</p>}
      </div>
      <ul className={`-mx-5 flex snap-x scroll-px-5 gap-4 overflow-x-auto px-5 pb-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 ${colunas}`}>
        {telas.map(([imagem, legenda]) => (
          <li key={legenda} className="w-56 shrink-0 snap-start sm:w-auto">
            <Image
              src={imagem}
              alt={legenda}
              sizes="(min-width: 1024px) 190px, (min-width: 640px) 30vw, 224px"
              className="rounded-2xl border border-zinc-200 shadow-sm"
            />
            <p className="mt-2 text-sm text-zinc-600">{legenda}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
