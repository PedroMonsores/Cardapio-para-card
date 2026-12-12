"use client";

import QRCode from "qrcode";
import { useEffect, useState, useSyncExternalStore } from "react";

const nadaAssinar = () => () => {};

/** QR geral com download em PNG e PDFs para impressão (RF-29, RF-30). */
export function GeradorQr({ slug, nomeLoja }: { slug: string; nomeLoja: string }) {
  const origem = useSyncExternalStore(nadaAssinar, () => window.location.origin, () => null);
  const url = origem ? `${origem}/${slug}` : null;
  const [svg, setSvg] = useState<string | null>(null);
  const [de, setDe] = useState("1");
  const [ate, setAte] = useState("10");

  useEffect(() => {
    if (!url) return;
    QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" }).then(setSvg);
  }, [url]);

  async function baixarPng() {
    if (!url) return;
    const dados = await QRCode.toDataURL(url, { width: 1024, margin: 2, errorCorrectionLevel: "M" });
    const link = document.createElement("a");
    link.href = dados;
    link.download = `qr-cardapio-${slug}.png`;
    link.click();
  }

  const nDe = Number(de);
  const nAte = Number(ate);
  const mesasValidas = Number.isInteger(nDe) && Number.isInteger(nAte) && nDe >= 1 && nAte >= nDe && nAte - nDe < 100;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">QR code</h1>

      <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-4">
        <h2 className="text-lg font-semibold">QR do cardápio</h2>
        <p className="text-sm text-zinc-600">Para balcão, vitrine, Instagram e sacolas de entrega. Abre o cardápio de {nomeLoja}.</p>
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
          <div
            className="size-48 shrink-0 rounded-xl border border-zinc-200 bg-white p-2 [&>svg]:size-full"
            role="img"
            aria-label={`QR code para ${url ?? "o cardápio"}`}
            dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
          />
          <div className="flex w-full flex-col gap-2">
            <p className="break-all text-sm text-zinc-500">{url ?? "…"}</p>
            <button type="button" onClick={baixarPng} disabled={!url} className="h-11 rounded-xl border border-zinc-300 px-4 text-sm font-medium hover:bg-zinc-50">
              Baixar imagem (PNG)
            </button>
            {/* Download de arquivo gerado por Route Handler: navegação comum, não do roteador. */}
            <a href="/painel/qr/pdf" download className="flex h-11 items-center justify-center rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white hover:bg-emerald-800">
              Baixar PDF para imprimir
            </a>
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-4">
        <h2 className="text-lg font-semibold">QR das mesas</h2>
        <p className="text-sm text-zinc-600">
          Cada mesa tem o próprio QR. O pedido chega no WhatsApp com o número da mesa e sem pedir endereço. O PDF sai em folhas A4, 4 mesas por folha, com linhas de corte.
        </p>
        <div className="flex items-end gap-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Da mesa</span>
            <input type="number" min={1} value={de} onChange={(e) => setDe(e.target.value)} className="h-12 w-24 rounded-xl border border-zinc-300 px-3" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">até a mesa</span>
            <input type="number" min={1} value={ate} onChange={(e) => setAte(e.target.value)} className="h-12 w-24 rounded-xl border border-zinc-300 px-3" />
          </label>
        </div>
        {mesasValidas ? (
          <a
            href={`/painel/qr/pdf?de=${nDe}&ate=${nAte}`}
            download
            className="flex h-12 items-center justify-center rounded-xl bg-emerald-700 px-4 font-medium text-white hover:bg-emerald-800"
          >
            Baixar PDF das mesas {nDe} a {nAte}
          </a>
        ) : (
          <p className="text-sm text-red-600">Escolha um intervalo válido, com até 100 mesas.</p>
        )}
      </section>
    </div>
  );
}
