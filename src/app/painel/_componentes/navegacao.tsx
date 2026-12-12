"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ABAS = [
  { href: "/painel", nome: "Início" },
  { href: "/painel/pedidos", nome: "Pedidos" },
  { href: "/painel/cardapio", nome: "Cardápio" },
  { href: "/painel/loja", nome: "Loja" },
  { href: "/painel/qr", nome: "QR code" },
];

export function Navegacao() {
  const caminho = usePathname();
  return <ListaAbas ativa={(href) => (href === "/painel" ? caminho === "/painel" : caminho.startsWith(href))} />;
}

/** Versão sem destaque, usada enquanto a rota atual não é conhecida. */
export function NavegacaoEstatica({ ativa }: { ativa?: string }) {
  return <ListaAbas ativa={(href) => href === ativa} />;
}

function ListaAbas({ ativa }: { ativa: (href: string) => boolean }) {
  return (
    <nav aria-label="Painel" className="mx-auto flex w-full max-w-3xl gap-1 overflow-x-auto px-4 [scrollbar-width:none]">
      {ABAS.map((aba) => (
        <Link
          key={aba.href}
          href={aba.href}
          aria-current={ativa(aba.href) ? "page" : undefined}
          className={`shrink-0 border-b-2 px-3 py-3 text-sm font-medium ${
            ativa(aba.href) ? "border-emerald-600 text-emerald-800" : "border-transparent text-zinc-600 hover:text-zinc-900"
          }`}
        >
          {aba.nome}
        </Link>
      ))}
    </nav>
  );
}
