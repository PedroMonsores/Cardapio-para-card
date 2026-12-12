-- Fase 5 — Piloto
-- Limite de pedidos por IP, métricas do piloto e anonimização de dados antigos (LGPD).

-- ---------------------------------------------------------------------------
-- Pedidos: dados para limite de abuso e para a métrica de tempo
-- ---------------------------------------------------------------------------

-- Hash do IP com sal secreto (nunca o IP puro): serve só para limitar pedidos seguidos.
alter table public.pedidos add column ip_hash text;
-- Segundos entre abrir o cardápio e gerar o pedido (métrica do PRD).
alter table public.pedidos add column duracao_segundos integer check (duracao_segundos between 0 and 86400);
-- Quando os dados pessoais do pedido foram apagados (ver anonimizar_pedidos_antigos).
alter table public.pedidos add column anonimizado_em timestamptz;

create index pedidos_limite_idx on public.pedidos (loja_id, ip_hash, criado_em desc);

-- ---------------------------------------------------------------------------
-- Visitas por dia (para a conversão visita → pedido)
-- ---------------------------------------------------------------------------

create table public.visitas_diarias (
  loja_id uuid not null references public.lojas (id) on delete cascade,
  dia date not null,
  visitas integer not null default 0 check (visitas >= 0),
  primary key (loja_id, dia)
);

alter table public.visitas_diarias enable row level security;
create policy "visitas: membro le" on public.visitas_diarias
  for select to authenticated
  using (public.eh_membro(loja_id));
revoke all on public.visitas_diarias from anon, authenticated;
grant select on public.visitas_diarias to authenticated;

-- O navegador conta uma visita por sessão. Só lojas ativas; o dia é o de Maceió.
create function public.registrar_visita(p_slug text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.visitas_diarias as v (loja_id, dia, visitas)
  select l.id, (now() at time zone 'America/Maceio')::date, 1
    from public.lojas l
   where l.slug = p_slug and l.ativa
  on conflict (loja_id, dia) do update set visitas = v.visitas + 1;
$$;

revoke execute on function public.registrar_visita(text) from public;
grant execute on function public.registrar_visita(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- LGPD: apaga nome, endereço e hash do IP de pedidos antigos, mantendo valores e itens
-- para as métricas. Rode manualmente ou agende (ver README).
-- ---------------------------------------------------------------------------

create function public.anonimizar_pedidos_antigos(p_dias integer default 90)
returns integer
language sql
security definer
set search_path = ''
as $$
  with alterados as (
    update public.pedidos
       set cliente_nome = 'Anonimizado',
           endereco = null,
           ip_hash = null,
           troco_para_centavos = null,
           anonimizado_em = now()
     where anonimizado_em is null
       and criado_em < now() - make_interval(days => greatest(p_dias, 1))
    returning 1
  )
  select count(*)::integer from alterados;
$$;

revoke execute on function public.anonimizar_pedidos_antigos(integer) from public, anon, authenticated;
