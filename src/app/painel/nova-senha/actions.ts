"use server";

import { redirect } from "next/navigation";
import { esquemaNovaSenha, primeiroErro } from "@/lib/painel/esquemas";
import { criarClienteServidor } from "@/lib/supabase/servidor";

export type EstadoNovaSenha = { erro: string | null };

export async function definirNovaSenha(_anterior: EstadoNovaSenha, formData: FormData): Promise<EstadoNovaSenha> {
  const dados = esquemaNovaSenha.safeParse({
    senha: String(formData.get("senha") ?? ""),
    confirmacao: String(formData.get("confirmacao") ?? ""),
  });
  if (!dados.success) return { erro: primeiroErro(dados.error) };

  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/entrar");

  const { error } = await supabase.auth.updateUser({ password: dados.data.senha });
  if (error) {
    return {
      erro: error.code === "same_password" ? "Escolha uma senha diferente da atual." : "Não foi possível trocar a senha. Tente de novo.",
    };
  }
  redirect("/painel?senha=alterada");
}
