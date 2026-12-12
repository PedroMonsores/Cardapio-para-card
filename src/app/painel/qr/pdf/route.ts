import { connection, type NextRequest } from "next/server";
import { carregarConfigDaLoja } from "@/lib/painel/dados";
import { obterLojaAtual } from "@/lib/painel/sessao";
import { gerarPdfQr, type CartaoQr } from "@/lib/qr/pdf";

const MAX_MESAS = 100;

/**
 * PDF com os QR codes da loja do usuário (RF-30).
 * /painel/qr/pdf             → QR geral do cardápio (delivery)
 * /painel/qr/pdf?de=1&ate=12 → um cartão por mesa, com ?mesa=N no link
 */
export async function GET(request: NextRequest) {
  await connection(); // sempre na hora: depende da sessão, nunca pré-renderizado

  const loja = await obterLojaAtual(); // sem sessão, redireciona para /entrar
  if (!loja) return new Response("Conta sem loja vinculada.", { status: 403 });
  const config = await carregarConfigDaLoja(loja.id);

  const base = `${request.nextUrl.origin}/${loja.slug}`;
  const de = Number(request.nextUrl.searchParams.get("de"));
  const ate = Number(request.nextUrl.searchParams.get("ate"));

  let cartoes: CartaoQr[];
  let arquivo: string;
  if (request.nextUrl.searchParams.has("de")) {
    if (!Number.isInteger(de) || !Number.isInteger(ate) || de < 1 || ate < de || ate - de + 1 > MAX_MESAS) {
      return new Response(`Informe mesas de 1 até no máximo ${MAX_MESAS} por arquivo.`, { status: 400 });
    }
    cartoes = Array.from({ length: ate - de + 1 }, (_, i) => ({ url: `${base}?mesa=${de + i}`, titulo: `Mesa ${de + i}` }));
    arquivo = `qr-mesas-${de}-a-${ate}-${loja.slug}.pdf`;
  } else {
    // Quatro cópias do QR geral na folha: para balcão, vitrine e sacolas.
    cartoes = Array.from({ length: 4 }, () => ({ url: base, titulo: "Cardápio" }));
    arquivo = `qr-cardapio-${loja.slug}.pdf`;
  }

  const pdf = await gerarPdfQr(config.nome, cartoes);
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${arquivo}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
