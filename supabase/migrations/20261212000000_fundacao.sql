-- Fase 1 — Fundação
-- Modelo de dados multi-loja com Row Level Security (RLS).
-- Valores em dinheiro sempre em centavos (integer).

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------

create table public.lojas (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (
      slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
      and char_length(slug) between 3 and 40
      -- Rotas do próprio app não podem virar endereço de loja.
      and slug not in ('painel', 'entrar', 'sair', 'api', 'admin', 'auth', 'recuperar-senha')
    ),
  nome text not null check (char_length(nome) between 1 and 80),
  logo_url text,
  -- Formato internacional, só dígitos: 55 + DDD + número.
  whatsapp text not null check (whatsapp ~ '^55[0-9]{10,11}$'),
  -- Lista de faixas: [{ "dia": 0-6 (0 = domingo), "abre": "18:00", "fecha": "23:30" }]
  horarios jsonb not null default '[]'::jsonb check (jsonb_typeof(horarios) = 'array'),
  -- null = segue o horário; true/false = aberta ou fechada manualmente.
  aberta_manual boolean,
  pedido_minimo_centavos integer not null default 0 check (pedido_minimo_centavos >= 0),
  formas_pagamento text[] not null default array['pix', 'dinheiro', 'cartao']
    check (formas_pagamento <@ array['pix', 'dinheiro', 'cartao']),
  chave_pix text,
  ativa boolean not null default true,
  ultimo_numero_pedido integer not null default 0,
  criado_em timestamptz not null default now()
);

-- Liga um usuário do Supabase Auth a uma loja.
create table public.membros (
  loja_id uuid not null references public.lojas (id) on delete cascade,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  papel text not null default 'dono' check (papel in ('dono', 'atendente')),
  criado_em timestamptz not null default now(),
  primary key (loja_id, usuario_id)
);
create index membros_usuario_idx on public.membros (usuario_id);

create table public.categorias (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 60),
  ordem integer not null default 0,
  visivel boolean not null default true,
  unique (id, loja_id)
);
create index categorias_loja_idx on public.categorias (loja_id, ordem);

-- loja_id é repetido nas tabelas filhas para a RLS ficar simples e rápida;
-- as chaves compostas garantem que ele bate com o do pai.
create table public.itens (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null,
  categoria_id uuid not null,
  nome text not null check (char_length(nome) between 1 and 80),
  descricao text not null default '',
  preco_centavos integer not null check (preco_centavos >= 0),
  foto_url text,
  esgotado boolean not null default false,
  visivel boolean not null default true,
  ordem integer not null default 0,
  unique (id, loja_id),
  foreign key (categoria_id, loja_id) references public.categorias (id, loja_id) on delete cascade
);
create index itens_categoria_idx on public.itens (categoria_id, ordem);
create index itens_loja_idx on public.itens (loja_id);

-- Ex.: "Tamanho" (mínimo 1, máximo 1), "Complementos" (mínimo 0, máximo 4).
create table public.grupos_opcoes (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null,
  item_id uuid not null,
  nome text not null check (char_length(nome) between 1 and 60),
  minimo integer not null default 0 check (minimo >= 0),
  maximo integer not null default 1 check (maximo >= 1 and maximo >= minimo),
  ordem integer not null default 0,
  unique (id, loja_id),
  foreign key (item_id, loja_id) references public.itens (id, loja_id) on delete cascade
);
create index grupos_opcoes_item_idx on public.grupos_opcoes (item_id, ordem);
create index grupos_opcoes_loja_idx on public.grupos_opcoes (loja_id);

create table public.opcoes (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null,
  grupo_id uuid not null,
  nome text not null check (char_length(nome) between 1 and 60),
  preco_extra_centavos integer not null default 0 check (preco_extra_centavos >= 0),
  esgotado boolean not null default false,
  ordem integer not null default 0,
  foreign key (grupo_id, loja_id) references public.grupos_opcoes (id, loja_id) on delete cascade
);
create index opcoes_grupo_idx on public.opcoes (grupo_id, ordem);
create index opcoes_loja_idx on public.opcoes (loja_id);

create table public.bairros (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 60),
  taxa_centavos integer not null default 0 check (taxa_centavos >= 0),
  unique (loja_id, nome)
);

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null references public.lojas (id) on delete cascade,
  numero integer not null,
  tipo text not null check (tipo in ('entrega', 'retirada', 'mesa')),
  mesa text,
  cliente_nome text not null,
  -- { "rua", "numero", "complemento", "referencia" }
  endereco jsonb,
  bairro_nome text,
  pagamento text not null check (pagamento in ('pix', 'dinheiro', 'cartao')),
  troco_para_centavos integer check (troco_para_centavos >= 0),
  subtotal_centavos integer not null check (subtotal_centavos >= 0),
  taxa_centavos integer not null default 0 check (taxa_centavos >= 0),
  total_centavos integer not null check (total_centavos >= 0),
  -- Cópia dos itens no momento do pedido; não muda se o cardápio mudar.
  itens jsonb not null check (jsonb_typeof(itens) = 'array'),
  criado_em timestamptz not null default now(),
  unique (loja_id, numero)
);
create index pedidos_loja_criado_idx on public.pedidos (loja_id, criado_em desc);

-- ---------------------------------------------------------------------------
-- Numeração de pedidos por loja (#1, #2, ...), sem buracos por concorrência
-- ---------------------------------------------------------------------------

create function public.numerar_pedido()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.lojas
     set ultimo_numero_pedido = ultimo_numero_pedido + 1
   where id = new.loja_id
  returning ultimo_numero_pedido into new.numero;
  return new;
end;
$$;

create trigger pedidos_numerar
  before insert on public.pedidos
  for each row execute function public.numerar_pedido();

-- ---------------------------------------------------------------------------
-- Funções auxiliares da RLS
-- ---------------------------------------------------------------------------

-- security definer: lê membros sem cair na própria RLS de membros.
create function public.eh_membro(p_loja_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.membros m
     where m.loja_id = p_loja_id
       and m.usuario_id = (select auth.uid())
  );
$$;

create function public.loja_publica(p_loja_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.lojas l where l.id = p_loja_id and l.ativa);
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.lojas enable row level security;
alter table public.membros enable row level security;
alter table public.categorias enable row level security;
alter table public.itens enable row level security;
alter table public.grupos_opcoes enable row level security;
alter table public.opcoes enable row level security;
alter table public.bairros enable row level security;
alter table public.pedidos enable row level security;

-- Lojas: qualquer um lê as ativas; membros leem e editam a própria.
-- Criar e apagar loja fica fora da API (SQL ou chave secreta).
create policy "lojas: leitura publica" on public.lojas
  for select to anon, authenticated
  using (ativa or public.eh_membro(id));
create policy "lojas: membro edita" on public.lojas
  for update to authenticated
  using (public.eh_membro(id))
  with check (public.eh_membro(id));

-- Membros: cada usuário vê só os próprios vínculos.
create policy "membros: ve os proprios" on public.membros
  for select to authenticated
  using (usuario_id = (select auth.uid()));

-- Cardápio: leitura pública do que é visível em loja ativa; membros fazem tudo.
create policy "categorias: leitura publica" on public.categorias
  for select to anon, authenticated
  using ((visivel and public.loja_publica(loja_id)) or public.eh_membro(loja_id));
create policy "categorias: membro escreve" on public.categorias
  for all to authenticated
  using (public.eh_membro(loja_id))
  with check (public.eh_membro(loja_id));

create policy "itens: leitura publica" on public.itens
  for select to anon, authenticated
  using ((visivel and public.loja_publica(loja_id)) or public.eh_membro(loja_id));
create policy "itens: membro escreve" on public.itens
  for all to authenticated
  using (public.eh_membro(loja_id))
  with check (public.eh_membro(loja_id));

create policy "grupos_opcoes: leitura publica" on public.grupos_opcoes
  for select to anon, authenticated
  using (public.loja_publica(loja_id) or public.eh_membro(loja_id));
create policy "grupos_opcoes: membro escreve" on public.grupos_opcoes
  for all to authenticated
  using (public.eh_membro(loja_id))
  with check (public.eh_membro(loja_id));

create policy "opcoes: leitura publica" on public.opcoes
  for select to anon, authenticated
  using (public.loja_publica(loja_id) or public.eh_membro(loja_id));
create policy "opcoes: membro escreve" on public.opcoes
  for all to authenticated
  using (public.eh_membro(loja_id))
  with check (public.eh_membro(loja_id));

create policy "bairros: leitura publica" on public.bairros
  for select to anon, authenticated
  using (public.loja_publica(loja_id) or public.eh_membro(loja_id));
create policy "bairros: membro escreve" on public.bairros
  for all to authenticated
  using (public.eh_membro(loja_id))
  with check (public.eh_membro(loja_id));

-- Pedidos: só membros leem. A criação é feita pelo servidor (Fase 3),
-- que recalcula os preços antes de gravar; o navegador nunca grava direto.
create policy "pedidos: membro le" on public.pedidos
  for select to authenticated
  using (public.eh_membro(loja_id));

-- Permissões de tabela (a RLS acima decide quais linhas).
-- O Supabase concede tudo por padrão; aqui fica só o necessário.
revoke all on public.lojas, public.membros, public.categorias, public.itens,
  public.grupos_opcoes, public.opcoes, public.bairros, public.pedidos from anon, authenticated;

grant select on public.lojas, public.categorias, public.itens, public.grupos_opcoes,
  public.opcoes, public.bairros to anon, authenticated;
grant select on public.membros, public.pedidos to authenticated;
grant insert, update, delete on public.categorias, public.itens, public.grupos_opcoes,
  public.opcoes, public.bairros to authenticated;

-- O dono edita os dados da loja, mas não o endereço (slug), a ativação
-- nem o contador de pedidos.
grant update (nome, logo_url, whatsapp, horarios, aberta_manual, pedido_minimo_centavos,
  formas_pagamento, chave_pix) on public.lojas to authenticated;

revoke execute on function public.numerar_pedido() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Storage: fotos dos itens e logos, em pastas por loja (<loja_id>/arquivo.webp)
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "fotos: membro envia" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'fotos'
    and public.eh_membro(((storage.foldername(name))[1])::uuid)
  );
create policy "fotos: membro atualiza" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'fotos'
    and public.eh_membro(((storage.foldername(name))[1])::uuid)
  );
create policy "fotos: membro apaga" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'fotos'
    and public.eh_membro(((storage.foldername(name))[1])::uuid)
  );
