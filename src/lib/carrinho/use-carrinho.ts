"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  adicionar,
  alterarQuantidade,
  conferir,
  desserializar,
  remover,
  serializar,
  type Aviso,
  type ItemNoCatalogo,
  type LinhaCarrinho,
  type NovaLinha,
} from "./carrinho";

// Um store por chave (uma por loja), salvo no localStorage e sincronizado entre abas.

type Store = { linhas: LinhaCarrinho[]; carregado: boolean; ouvintes: Set<() => void> };

const VAZIO: LinhaCarrinho[] = [];
const stores = new Map<string, Store>();

function obterStore(chave: string): Store {
  let store = stores.get(chave);
  if (!store) {
    store = { linhas: VAZIO, carregado: false, ouvintes: new Set() };
    stores.set(chave, store);
  }
  if (!store.carregado && typeof window !== "undefined") {
    store.linhas = desserializar(lerArmazenamento(chave), Date.now());
    store.carregado = true;
  }
  return store;
}

function lerArmazenamento(chave: string): string | null {
  try {
    return window.localStorage.getItem(chave);
  } catch {
    return null; // navegação privada ou armazenamento bloqueado
  }
}

function gravar(chave: string, linhas: LinhaCarrinho[]) {
  const store = obterStore(chave);
  store.linhas = linhas;
  try {
    if (linhas.length === 0) window.localStorage.removeItem(chave);
    else window.localStorage.setItem(chave, serializar(linhas, Date.now()));
  } catch {
    // Sem armazenamento, o carrinho funciona só enquanto a página estiver aberta.
  }
  store.ouvintes.forEach((ouvinte) => ouvinte());
}

function assinar(chave: string, ouvinte: () => void) {
  const store = obterStore(chave);
  store.ouvintes.add(ouvinte);

  const aoMudarEmOutraAba = (evento: StorageEvent) => {
    if (evento.key !== chave) return;
    store.linhas = desserializar(evento.newValue, Date.now());
    store.ouvintes.forEach((o) => o());
  };
  window.addEventListener("storage", aoMudarEmOutraAba);

  return () => {
    store.ouvintes.delete(ouvinte);
    window.removeEventListener("storage", aoMudarEmOutraAba);
  };
}

/**
 * Confere o carrinho salvo com o catálogo atual (preços e esgotados) e devolve os avisos.
 * Chame uma vez ao abrir a página, depois da hidratação.
 */
export function conferirCarrinho(
  chave: string,
  buscar: (itemId: string) => ItemNoCatalogo | null,
): Aviso[] {
  const store = obterStore(chave);
  const { linhas, avisos } = conferir(store.linhas, buscar);
  if (avisos.length > 0) gravar(chave, linhas);
  return avisos;
}

export function useCarrinho(chave: string) {
  const linhas = useSyncExternalStore(
    useCallback((ouvinte) => assinar(chave, ouvinte), [chave]),
    () => obterStore(chave).linhas,
    () => VAZIO, // no servidor e na hidratação, o carrinho começa vazio
  );

  return {
    linhas,
    adicionar: useCallback((nova: NovaLinha) => gravar(chave, adicionar(obterStore(chave).linhas, nova)), [chave]),
    alterarQuantidade: useCallback(
      (id: string, quantidade: number) => gravar(chave, alterarQuantidade(obterStore(chave).linhas, id, quantidade)),
      [chave],
    ),
    remover: useCallback((id: string) => gravar(chave, remover(obterStore(chave).linhas, id)), [chave]),
    limpar: useCallback(() => gravar(chave, []), [chave]),
  };
}
