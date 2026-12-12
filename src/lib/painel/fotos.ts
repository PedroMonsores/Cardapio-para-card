// Fotos no bucket público "fotos" do Supabase Storage, em pastas por loja: <loja_id>/<arquivo>.webp

const MARCADOR = "/storage/v1/object/public/fotos/";

/** Caminho dentro do bucket a partir da URL pública; null se não for uma foto do bucket. */
export function caminhoDaFoto(url: string): string | null {
  const i = url.indexOf(MARCADOR);
  if (i < 0) return null;
  const caminho = decodeURIComponent(url.slice(i + MARCADOR.length).split("?")[0]);
  return /^[\w-]+\/[\w.-]+$/.test(caminho) ? caminho : null;
}

export const LADO_MAXIMO_FOTO = 1200;
export const QUALIDADE_FOTO = 0.82;

/**
 * Reduz a foto no navegador antes do envio (RF-24): no máximo 1200 px no maior lado,
 * convertida para WebP. Uma foto de celular de 4 MB costuma cair para 100 a 250 KB.
 */
export async function prepararFoto(arquivo: File, ladoMaximo = LADO_MAXIMO_FOTO): Promise<Blob> {
  if (!arquivo.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem.");
  const imagem = await createImageBitmap(arquivo);
  const escala = Math.min(1, ladoMaximo / Math.max(imagem.width, imagem.height));
  const largura = Math.round(imagem.width * escala);
  const altura = Math.round(imagem.height * escala);

  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;
  const contexto = canvas.getContext("2d");
  if (!contexto) throw new Error("Seu navegador não conseguiu processar a foto.");
  contexto.drawImage(imagem, 0, 0, largura, altura);
  imagem.close();

  let blob = await new Promise<Blob | null>((resolver) => canvas.toBlob(resolver, "image/webp", QUALIDADE_FOTO));
  // Navegadores sem WebP devolvem PNG, que fica pesado: nesse caso, JPEG.
  if (blob && blob.type !== "image/webp") {
    blob = await new Promise<Blob | null>((resolver) => canvas.toBlob(resolver, "image/jpeg", QUALIDADE_FOTO));
  }
  if (!blob) throw new Error("Seu navegador não conseguiu converter a foto.");
  return blob;
}

/** Extensão do arquivo conforme o que o navegador conseguiu gerar (Safari antigo não gera WebP). */
export function extensaoDaFoto(tipo: string): "webp" | "jpg" | "png" {
  if (tipo === "image/webp") return "webp";
  if (tipo === "image/png") return "png";
  return "jpg";
}
