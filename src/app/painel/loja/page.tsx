import type { Metadata } from "next";
import { Suspense } from "react";
import { carregarConfigDaLoja } from "@/lib/painel/dados";
import { obterLojaAtual } from "@/lib/painel/sessao";
import { Carregando, SemLoja } from "../_componentes/estados";
import { FormularioLoja } from "./formulario-loja";

export const metadata: Metadata = { title: "Loja" };

export default function PaginaLoja() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  );
}

async function Conteudo() {
  const loja = await obterLojaAtual();
  if (!loja) return <SemLoja />;
  const config = await carregarConfigDaLoja(loja.id);
  return <FormularioLoja loja={config} />;
}
