"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { criarClienteServidor } from "@/lib/supabase/servidor";

export type EstadoRecuperar = { enviado: boolean; erro: string | null };

export async function solicitarRecuperacao(_anterior: EstadoRecuperar, formData: FormData): Promise<EstadoRecuperar> {
  const email = z.email().safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  if (!email.success) return { enviado: false, erro: "Informe um e-mail válido." };
  if (!supabaseConfigurado()) return { enviado: false, erro: "O Supabase ainda não foi configurado neste ambiente." };

  const cabecalhos = await headers();
  const origem = cabecalhos.get("origin") ?? `https://${cabecalhos.get("host")}`;

  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: `${origem}/auth/confirmar?proximo=/painel/nova-senha`,
  });

  // Limite de envios estourado: avisa. Outros erros (ex.: e-mail sem conta) não são
  // revelados, para ninguém descobrir quais e-mails têm conta.
  if (error?.code === "over_email_send_rate_limit") {
    return { enviado: false, erro: "Muitas tentativas. Espere alguns minutos e tente de novo." };
  }
  if (error) console.error("resetPasswordForEmail", error);
  return { enviado: true, erro: null };
}
