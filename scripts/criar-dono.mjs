// Cria (ou reaproveita) um login no Supabase Auth e liga à loja indicada.
// Uso: npm run criar-dono -- <slug-da-loja> <email> <senha>
// Precisa de SUPABASE_SECRET_KEY no .env.local (nunca exponha essa chave no navegador).

import { createClient } from "@supabase/supabase-js";

const [slug, email, senha] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chaveSecreta = process.env.SUPABASE_SECRET_KEY;

if (!slug || !email || !senha) {
  console.error("Uso: npm run criar-dono -- <slug-da-loja> <email> <senha>");
  process.exit(1);
}
if (!url || !chaveSecreta) {
  console.error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY no .env.local.");
  process.exit(1);
}
if (senha.length < 8) {
  console.error("Use uma senha com pelo menos 8 caracteres.");
  process.exit(1);
}

const admin = createClient(url, chaveSecreta, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data: loja, error: erroLoja } = await admin
  .from("lojas")
  .select("id, nome")
  .eq("slug", slug)
  .maybeSingle();

if (erroLoja || !loja) {
  console.error(`Loja "${slug}" não encontrada.`, erroLoja?.message ?? "");
  process.exit(1);
}

async function obterUsuario() {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: senha,
    email_confirm: true,
  });
  if (!error) return { id: data.user.id, novo: true };
  if (error.code !== "email_exists") throw error;

  // Já existe: procura o usuário pelo e-mail.
  for (let page = 1; ; page++) {
    const { data: lista, error: erroLista } = await admin.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (erroLista) throw erroLista;
    const usuario = lista.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (usuario) return { id: usuario.id, novo: false };
    if (lista.users.length < 200) throw new Error("Usuário existente não encontrado.");
  }
}

const usuario = await obterUsuario();

const { error: erroMembro } = await admin
  .from("membros")
  .upsert({ loja_id: loja.id, usuario_id: usuario.id, papel: "dono" });

if (erroMembro) {
  console.error("Não foi possível ligar o usuário à loja:", erroMembro.message);
  process.exit(1);
}

console.log(
  `${usuario.novo ? "Login criado" : "Login existente"} para ${email}, ligado à loja "${loja.nome}" (${slug}).`,
);
