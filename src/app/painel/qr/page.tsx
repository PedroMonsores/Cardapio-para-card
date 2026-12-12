import type { Metadata } from "next";
import { Suspense } from "react";
import { obterLojaAtual } from "@/lib/painel/sessao";
import { Carregando, SemLoja } from "../_componentes/estados";
import { GeradorQr } from "./gerador-qr";

export const metadata: Metadata = { title: "QR code" };

export default function PaginaQr() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  );
}

async function Conteudo() {
  const loja = await obterLojaAtual();
  if (!loja) return <SemLoja />;
  return <GeradorQr slug={loja.slug} nomeLoja={loja.nome} />;
}
