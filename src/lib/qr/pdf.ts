import QRCode from "qrcode";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

// PDF A4 com cartões de QR code para recortar (RF-30): 4 por página, com linhas de corte.

const A4 = { largura: 595.28, altura: 841.89 };
const MARGEM = 28;
const COLUNAS = 2;
const LINHAS = 2;
const PRETO = rgb(0.09, 0.09, 0.11);
const CINZA = rgb(0.45, 0.45, 0.48);

export type CartaoQr = { url: string; titulo: string };

export async function gerarPdfQr(nomeLoja: string, cartoes: CartaoQr[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`QR codes – ${nomeLoja}`);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const negrito = await pdf.embedFont(StandardFonts.HelveticaBold);

  const largura = (A4.largura - 2 * MARGEM) / COLUNAS;
  const altura = (A4.altura - 2 * MARGEM) / LINHAS;
  const porPagina = COLUNAS * LINHAS;

  for (let inicio = 0; inicio < cartoes.length; inicio += porPagina) {
    const pagina = pdf.addPage([A4.largura, A4.altura]);
    linhasDeCorte(pagina, largura, altura);
    cartoes.slice(inicio, inicio + porPagina).forEach((cartao, i) => {
      const x = MARGEM + (i % COLUNAS) * largura;
      const y = A4.altura - MARGEM - (Math.floor(i / COLUNAS) + 1) * altura;
      desenharCartao(pagina, { x, y, largura, altura }, cartao, nomeLoja, regular, negrito);
    });
  }

  return pdf.save();
}

function desenharCartao(
  pagina: PDFPage,
  caixa: { x: number; y: number; largura: number; altura: number },
  cartao: CartaoQr,
  nomeLoja: string,
  regular: PDFFont,
  negrito: PDFFont,
) {
  const centro = caixa.x + caixa.largura / 2;
  let topo = caixa.y + caixa.altura - 40;

  texto(pagina, seguro(nomeLoja, negrito), negrito, 15, centro, topo, PRETO, caixa.largura - 32);
  topo -= 34;
  texto(pagina, seguro(cartao.titulo, negrito), negrito, 26, centro, topo, PRETO, caixa.largura - 32);

  const lado = Math.min(caixa.largura - 64, 190);
  topo -= 18;
  desenharQr(pagina, cartao.url, centro - lado / 2, topo - lado, lado);
  topo -= lado + 28;

  texto(pagina, "Aponte a câmera do celular", regular, 11, centro, topo, PRETO, caixa.largura - 32);
  texto(pagina, "para ver o cardápio e pedir", regular, 11, centro, topo - 15, PRETO, caixa.largura - 32);
  texto(pagina, seguro(cartao.url.replace(/^https?:\/\//, ""), regular), regular, 8, centro, caixa.y + 22, CINZA, caixa.largura - 32);
}

/** QR em vetor: módulos pretos em retângulos, juntando os vizinhos de cada linha. */
function desenharQr(pagina: PDFPage, url: string, x: number, y: number, lado: number) {
  const { modules } = QRCode.create(url, { errorCorrectionLevel: "M" });
  const modulo = lado / modules.size;
  for (let linha = 0; linha < modules.size; linha++) {
    let coluna = 0;
    while (coluna < modules.size) {
      if (!modules.get(linha, coluna)) {
        coluna++;
        continue;
      }
      const inicio = coluna;
      while (coluna < modules.size && modules.get(linha, coluna)) coluna++;
      pagina.drawRectangle({
        x: x + inicio * modulo,
        y: y + lado - (linha + 1) * modulo,
        width: (coluna - inicio) * modulo + 0.2, // sobreposição mínima evita frestas na impressão
        height: modulo + 0.2,
        color: PRETO,
      });
    }
  }
}

function linhasDeCorte(pagina: PDFPage, largura: number, altura: number) {
  const tracejado = { thickness: 0.5, color: rgb(0.75, 0.75, 0.78), dashArray: [4, 4] };
  for (let c = 1; c < COLUNAS; c++) {
    const x = MARGEM + c * largura;
    pagina.drawLine({ start: { x, y: MARGEM }, end: { x, y: A4.altura - MARGEM }, ...tracejado });
  }
  for (let l = 1; l < LINHAS; l++) {
    const y = MARGEM + l * altura;
    pagina.drawLine({ start: { x: MARGEM, y }, end: { x: A4.largura - MARGEM, y }, ...tracejado });
  }
}

function texto(pagina: PDFPage, conteudo: string, fonte: PDFFont, tamanho: number, centro: number, y: number, cor: ReturnType<typeof rgb>, maximo: number) {
  let t = tamanho;
  while (t > 7 && fonte.widthOfTextAtSize(conteudo, t) > maximo) t -= 0.5;
  pagina.drawText(conteudo, { x: centro - fonte.widthOfTextAtSize(conteudo, t) / 2, y, size: t, font: fonte, color: cor });
}

/** A fonte padrão do PDF não tem emoji e alguns símbolos: tira o que ela não consegue escrever. */
export function seguro(conteudo: string, fonte: PDFFont): string {
  return [...conteudo]
    .filter((c) => {
      try {
        fonte.encodeText(c);
        return true;
      } catch {
        return false;
      }
    })
    .join("")
    .trim();
}
