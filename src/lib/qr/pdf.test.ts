import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { gerarPdfQr } from "./pdf";

describe("gerarPdfQr", () => {
  it("gera um A4 com 4 cartões por página", async () => {
    const cartoes = Array.from({ length: 5 }, (_, i) => ({ url: `https://exemplo.com/demo?mesa=${i + 1}`, titulo: `Mesa ${i + 1}` }));
    const bytes = await gerarPdfQr("Açaí da Esquina 🍧", cartoes);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");

    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(2);
    const { width, height } = pdf.getPage(0).getSize();
    expect(Math.round(width)).toBe(595);
    expect(Math.round(height)).toBe(842);
  });
});
