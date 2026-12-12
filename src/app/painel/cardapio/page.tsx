import type { Metadata } from "next";
import { Suspense } from "react";
import { carregarCardapioDoPainel } from "@/lib/painel/dados";
import { obterLojaAtual } from "@/lib/painel/sessao";
import { SemLoja, Carregando } from "../_componentes/estados";
import { EditorCardapio } from "./editor-cardapio";

export const metadata: Metadata = { title: "Cardápio" };

export default function PaginaCardapio() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  );
}

async function Conteudo() {
  const loja = await obterLojaAtual();
  if (!loja) return <SemLoja />;
  const categorias = await carregarCardapioDoPainel(loja.id);
  return <EditorCardapio categorias={categorias} slug={loja.slug} />;
}
