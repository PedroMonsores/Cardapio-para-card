import Image from "next/image";

/** Foto do item, ou um espaço neutro com a inicial quando não há foto (RF-03). */
export function FotoItem({
  url,
  nome,
  className,
  sizes,
}: {
  url: string | null;
  nome: string;
  className: string;
  sizes: string;
}) {
  if (!url) {
    return (
      <div
        aria-hidden
        className={`grid place-items-center bg-zinc-100 text-2xl font-semibold text-zinc-400 ${className}`}
      >
        {nome.charAt(0).toUpperCase()}
      </div>
    );
  }
  return (
    <div className={`relative overflow-hidden bg-zinc-100 ${className}`}>
      <Image src={url} alt={nome} fill sizes={sizes} unoptimized={url.endsWith(".svg")} className="object-cover" />
    </div>
  );
}
