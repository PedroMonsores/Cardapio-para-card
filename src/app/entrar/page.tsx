import type { Metadata } from "next";
import Link from "next/link";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { FormularioEntrar } from "./formulario";

export const metadata: Metadata = { title: "Entrar" };

export default function PaginaEntrar() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-6 py-16">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Painel da loja</h1>
        <p className="text-zinc-600">Entre com o e-mail e a senha da sua loja.</p>
      </div>
      {supabaseConfigurado() ? (
        <>
          <FormularioEntrar />
          <Link href="/entrar/recuperar" className="-mt-4 text-center text-sm text-emerald-700 hover:underline">
            Esqueci minha senha
          </Link>
        </>
      ) : (
        <p className="rounded-2xl bg-amber-50 p-4 text-amber-900">
          Esta é a versão de vitrine: o painel não fica aberto ao público. Veja as telas do painel na{" "}
          <Link href="/#painel" className="font-medium underline">página inicial</Link>.
        </p>
      )}
      <Link href="/" className="text-center text-sm text-zinc-500 hover:text-zinc-800">
        Voltar ao início
      </Link>
    </main>
  );
}
