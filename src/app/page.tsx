import Link from "next/link";

export default function Inicio() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-6 py-16">
      <div className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">
          Cardápio digital com pedido pelo WhatsApp
        </h1>
        <p className="text-zinc-600">
          O cliente monta o pedido no celular e envia pronto para o WhatsApp da loja,
          com itens, total e endereço.
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <Link
          href="/demo"
          className="rounded-xl bg-emerald-600 px-4 py-3 text-center font-medium text-white hover:bg-emerald-700"
        >
          Ver a loja de demonstração
        </Link>
        <Link
          href="/painel"
          className="rounded-xl border border-zinc-300 px-4 py-3 text-center font-medium hover:bg-zinc-50"
        >
          Entrar no painel da loja
        </Link>
      </div>
    </main>
  );
}
