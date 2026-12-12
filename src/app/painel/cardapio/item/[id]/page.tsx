import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { carregarCategoriasResumo, carregarItemDoPainel } from "@/lib/painel/dados";
import { obterLojaAtual } from "@/lib/painel/sessao";
import { Carregando, SemLoja } from "../../../_componentes/estados";
import { FormularioItem } from "./formulario-item";

export const metadata: Metadata = { title: "Item" };

/** /painel/cardapio/item/novo?categoria=<id> cria; /painel/cardapio/item/<id> edita. */
export default function PaginaItem(props: PageProps<"/painel/cardapio/item/[id]">) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo {...props} />
    </Suspense>
  );
}

async function Conteudo({ params, searchParams }: PageProps<"/painel/cardapio/item/[id]">) {
  const [{ id }, busca, loja] = await Promise.all([params, searchParams, obterLojaAtual()]);
  if (!loja) return <SemLoja />;

  const categorias = await carregarCategoriasResumo(loja.id);
  if (categorias.length === 0) {
    return <p className="rounded-2xl bg-amber-50 p-5">Crie uma categoria antes de cadastrar itens.</p>;
  }

  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (id !== "novo" && !UUID.test(id)) notFound();
  const item = id === "novo" ? null : await carregarItemDoPainel(loja.id, id);
  if (id !== "novo" && !item) notFound();

  const categoria = typeof busca.categoria === "string" && categorias.some((c) => c.id === busca.categoria) ? busca.categoria : null;

  return <FormularioItem key={item?.id ?? "novo"} lojaId={loja.id} item={item} categorias={categorias} categoriaInicial={categoria} />;
}
