-- Fase 6 — Pós-MVP
-- Cidade da loja, exigida no Pix copia e cola (campo "cidade do recebedor" do BR Code).

alter table public.lojas
  add column cidade text not null default 'Maceió' check (char_length(cidade) between 1 and 40);

grant update (cidade) on public.lojas to authenticated;
