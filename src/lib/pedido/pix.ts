// Pix copia e cola (BR Code estático, padrão EMV do Banco Central) com o valor do pedido.
// O cliente cola no app do banco e o valor já vem preenchido.

/** Campo EMV: id + tamanho com 2 dígitos + valor. */
function campo(id: string, valor: string): string {
  return `${id}${String(valor.length).padStart(2, "0")}${valor}`;
}

/** Nome e cidade só aceitam caracteres básicos: tira acentos e símbolos e corta no limite. */
export function textoPix(texto: string, limite: number): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^A-Za-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, limite)
    .trim();
}

/** CRC16-CCITT (polinômio 0x1021, início 0xFFFF), exigido no campo 63. */
export function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export type DadosPix = {
  chave: string;
  /** Nome de quem recebe; até 25 caracteres. */
  nome: string;
  /** Cidade de quem recebe; até 15 caracteres. */
  cidade: string;
  /** Valor em centavos; null deixa o valor livre. */
  valorCentavos: number | null;
  /** Identificador que aparece no extrato da loja; até 25 letras e números. */
  identificador?: string;
};

export function pixCopiaECola({ chave, nome, cidade, valorCentavos, identificador }: DadosPix): string {
  const contaPix = campo("00", "br.gov.bcb.pix") + campo("01", chave.trim());
  const txid = (identificador ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***";

  const semCrc =
    campo("00", "01") +
    campo("26", contaPix) +
    campo("52", "0000") +
    campo("53", "986") +
    (valorCentavos !== null ? campo("54", (valorCentavos / 100).toFixed(2)) : "") +
    campo("58", "BR") +
    campo("59", textoPix(nome, 25) || "LOJA") +
    campo("60", textoPix(cidade, 15) || "MACEIO") +
    campo("62", campo("05", txid)) +
    "6304";

  return semCrc + crc16(semCrc);
}
