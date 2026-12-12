// Visita e tempo até o pedido, guardados por sessão do navegador (aba).
// Fechar a aba e voltar conta como nova visita.

const chave = (slug: string) => `visita:${slug}`;

/** Marca o início da visita e devolve true só na primeira vez da sessão (para contar a visita uma vez). */
export function iniciarVisita(slug: string): boolean {
  try {
    if (window.sessionStorage.getItem(chave(slug))) return false;
    window.sessionStorage.setItem(chave(slug), String(Date.now()));
    return true;
  } catch {
    return false; // sem armazenamento: não mede
  }
}

/** Segundos desde o início da visita; null quando não há registro. */
export function segundosDesdeInicio(slug: string): number | null {
  try {
    const inicio = Number(window.sessionStorage.getItem(chave(slug)));
    if (!inicio) return null;
    const segundos = Math.round((Date.now() - inicio) / 1000);
    return segundos >= 0 && segundos <= 86400 ? segundos : null;
  } catch {
    return null;
  }
}

/** Depois de um pedido, o próximo pedido na mesma visita mede a partir de agora. */
export function reiniciarTempo(slug: string) {
  try {
    window.sessionStorage.setItem(chave(slug), String(Date.now()));
  } catch {
    // sem armazenamento: nada a fazer
  }
}
