import Link from "next/link";

export default function NaoEncontrado() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 px-6 py-16 text-center">
      <h1 className="text-2xl font-semibold">Página não encontrada</h1>
      <p className="text-zinc-600">Confira o endereço da loja ou o QR code que você escaneou.</p>
      <Link href="/" className="text-emerald-700 hover:underline">
        Ir para o início
      </Link>
    </main>
  );
}
