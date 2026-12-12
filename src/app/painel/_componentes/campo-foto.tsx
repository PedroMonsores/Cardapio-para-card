"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { extensaoDaFoto, prepararFoto } from "@/lib/painel/fotos";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

/**
 * Escolhe uma foto, reduz no navegador e envia direto ao Supabase Storage
 * na pasta da loja. Devolve a URL pública; o formulário salva a URL depois.
 */
export function CampoFoto({
  lojaId,
  url,
  aoMudar,
  rotulo = "Foto",
  formato = "aspect-[4/3] w-full",
  ladoMaximo,
}: {
  lojaId: string;
  url: string | null;
  aoMudar: (url: string | null) => void;
  rotulo?: string;
  formato?: string;
  ladoMaximo?: number;
}) {
  const entrada = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function aoEscolher(arquivo: File | undefined) {
    if (!arquivo) return;
    setErro(null);
    setEnviando(true);
    try {
      const foto = await prepararFoto(arquivo, ladoMaximo);
      const caminho = `${lojaId}/${crypto.randomUUID()}.${extensaoDaFoto(foto.type)}`;
      const supabase = criarClienteNavegador();
      const { error } = await supabase.storage.from("fotos").upload(caminho, foto, {
        contentType: foto.type,
        cacheControl: "31536000", // nome único por envio: pode ficar em cache por 1 ano
      });
      if (error) throw new Error("Não foi possível enviar a foto. Tente de novo.");
      aoMudar(supabase.storage.from("fotos").getPublicUrl(caminho).data.publicUrl);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível usar essa foto.");
    } finally {
      setEnviando(false);
      if (entrada.current) entrada.current.value = "";
    }
  }

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium">{rotulo}</span>
      <div className="flex items-center gap-4">
        <div className={`relative overflow-hidden rounded-2xl bg-zinc-100 ${formato} max-w-48`}>
          {url ? (
            <Image src={url} alt="" fill sizes="192px" unoptimized={url.endsWith(".svg")} className="object-cover" />
          ) : (
            <span className="absolute inset-0 grid place-items-center text-sm text-zinc-500">Sem foto</span>
          )}
          {enviando && <span className="absolute inset-0 grid place-items-center bg-white/70 text-sm">Enviando…</span>}
        </div>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => entrada.current?.click()}
            disabled={enviando}
            className="h-11 rounded-xl border border-zinc-300 px-4 text-sm font-medium hover:bg-zinc-50 disabled:opacity-50"
          >
            {url ? "Trocar" : "Escolher foto"}
          </button>
          {url && (
            <button type="button" onClick={() => aoMudar(null)} disabled={enviando} className="h-11 rounded-xl px-4 text-sm text-red-600 hover:bg-red-50">
              Remover
            </button>
          )}
        </div>
      </div>
      <input ref={entrada} type="file" accept="image/*" className="sr-only" onChange={(e) => aoEscolher(e.target.files?.[0])} />
      {erro && <p className="mt-2 text-sm text-red-600" role="alert">{erro}</p>}
    </div>
  );
}
