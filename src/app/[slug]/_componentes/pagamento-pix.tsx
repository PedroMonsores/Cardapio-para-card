"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

/** Pix copia e cola do pedido, com botão de copiar e QR para pagar de outro aparelho. */
export function PagamentoPix({ codigo }: { codigo: string }) {
  const [copiado, setCopiado] = useState(false);
  const [svg, setSvg] = useState<string | null>(null);
  const [mostrarQr, setMostrarQr] = useState(false);

  useEffect(() => {
    if (mostrarQr && !svg) QRCode.toString(codigo, { type: "svg", margin: 1 }).then(setSvg);
  }, [mostrarQr, svg, codigo]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigo);
    } catch {
      // Sem permissão de área de transferência: seleciona o texto para o cliente copiar.
      const campo = document.getElementById("codigo-pix") as HTMLTextAreaElement | null;
      campo?.select();
      return;
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 3000);
  }

  return (
    <div className="space-y-3 rounded-2xl bg-emerald-50 p-4 text-left">
      <p className="font-semibold text-emerald-900">Pague com Pix copia e cola</p>
      <p className="text-sm text-emerald-900">O valor do pedido já vem preenchido no app do banco.</p>
      <textarea
        id="codigo-pix"
        readOnly
        value={codigo}
        rows={3}
        aria-label="Código Pix copia e cola"
        onFocus={(e) => e.currentTarget.select()}
        className="w-full resize-none rounded-xl border border-emerald-200 bg-white p-3 font-mono text-xs break-all text-zinc-700"
      />
      <button
        type="button"
        onClick={copiar}
        className="h-12 w-full rounded-xl bg-emerald-700 font-medium text-white hover:bg-emerald-800"
      >
        {copiado ? "Código copiado ✓" : "Copiar código Pix"}
      </button>
      <button type="button" onClick={() => setMostrarQr((v) => !v)} className="w-full text-sm text-emerald-800 underline">
        {mostrarQr ? "Esconder QR code" : "Pagar de outro aparelho (QR code)"}
      </button>
      {mostrarQr && (
        <div
          role="img"
          aria-label="QR code do Pix"
          className="mx-auto size-56 rounded-xl bg-white p-2 [&>svg]:size-full"
          dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
        />
      )}
    </div>
  );
}
