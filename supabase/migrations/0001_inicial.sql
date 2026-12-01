-- Save Point · migração inicial
-- Tipos, tabelas, view da biblioteca, segurança por usuário (RLS) e gatilhos.
-- Rode no SQL Editor do Supabase antes da 0002.

-- ───────────── Tipos ─────────────

create type public.status_jogo as enum ('quero_jogar', 'jogando', 'concluido', 'pausado', 'abandonado');
create type public.prioridade_jogo as enum ('baixa', 'media', 'alta');
create type public.tema_app as enum ('claro', 'escuro', 'auto');

-- Hoje no fuso do app (o mesmo que o core usa).
create function public.hoje_sp() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Sao_Paulo')::date
$$;

-- Mantém atualizado_em em dia.
create function public.tocar_atualizado_em() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

-- ───────────── Perfis ─────────────

create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  tema public.tema_app not null default 'auto',
  meta_anual integer check (meta_anual is null or meta_anual between 1 and 999),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create trigger perfis_atualizado_em before update on public.perfis
  for each row execute function public.tocar_atualizado_em();

-- Todo usuário novo ganha um perfil.
create function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id) values (new.id) on conflict do nothing;
  return new;
end $$;

create trigger usuario_criado after insert on auth.users
  for each row execute function public.criar_perfil();

-- ───────────── Plataformas ─────────────

create table public.plataformas (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  nome text not null,
  ordem smallint not null default 0
);

insert into public.plataformas (id, nome, ordem) values
  ('pc', 'PC', 1),
  ('playstation-5', 'PlayStation 5', 2),
  ('playstation-4', 'PlayStation 4', 3),
  ('xbox-series', 'Xbox Series', 4),
  ('xbox-one', 'Xbox One', 5),
  ('switch-2', 'Nintendo Switch 2', 6),
  ('switch', 'Nintendo Switch', 7),
  ('steam-deck', 'Steam Deck', 8),
  ('celular', 'Celular', 9),
  ('retro', 'Retrô / emulação', 10);

create table public.usuario_plataformas (
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  plataforma_id text not null references public.plataformas (id),
  primary key (usuario_id, plataforma_id)
);

-- ───────────── Catálogo (cópia do IGDB) ─────────────
-- Compartilhado entre usuários. Só é gravado pela função adicionar_jogo (0002).

create table public.catalogo (
  id uuid primary key default gen_random_uuid(),
  fonte text not null default 'igdb' check (fonte in ('igdb')),
  id_externo bigint not null,
  titulo text not null check (length(trim(titulo)) > 0),
  ano smallint check (ano is null or ano between 1950 and 2100),
  estudio text,
  generos text[] not null default '{}',
  plataformas text[] not null default '{}',
  capa_url text check (capa_url is null or capa_url like 'https://images.igdb.com/%'),
  duracao_media_min integer check (duracao_media_min is null or duracao_media_min > 0),
  atualizado_em timestamptz not null default now(),
  unique (fonte, id_externo)
);

-- ───────────── Jogos (a biblioteca de cada usuário) ─────────────

create table public.jogos (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  catalogo_id uuid not null references public.catalogo (id),
  plataforma_id text not null references public.plataformas (id),
  status public.status_jogo not null default 'quero_jogar',
  prioridade public.prioridade_jogo,
  posicao_fila integer check (posicao_fila is null or posicao_fila > 0),
  nota smallint check (nota is null or nota between 1 and 5),
  minutos_jogados integer not null default 0 check (minutos_jogados >= 0),
  iniciado_em date,
  concluido_em date,
  anotacoes text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (usuario_id, catalogo_id, plataforma_id),
  -- Só a fila tem posição.
  check ((status = 'quero_jogar') = (posicao_fila is not null))
);

create index jogos_usuario_status on public.jogos (usuario_id, status);
create index jogos_fila on public.jogos (usuario_id, posicao_fila) where posicao_fila is not null;

-- Regras do status (as mesmas do core/status.ts):
-- • primeira vez em Jogando (ou direto em Concluído) preenche iniciado_em;
-- • Concluído preenche concluido_em;
-- • entrar na fila põe o jogo no fim; sair dela limpa a posição.
-- Datas já preenchidas nunca são sobrescritas.
create function public.regras_do_status() returns trigger
language plpgsql set search_path = '' as $$
declare
  mudou boolean := tg_op = 'INSERT' or new.status is distinct from old.status;
begin
  if not mudou then
    return new;
  end if;

  if new.status in ('jogando', 'concluido') and new.iniciado_em is null then
    new.iniciado_em := public.hoje_sp();
  end if;
  if new.status = 'concluido' and new.concluido_em is null then
    new.concluido_em := public.hoje_sp();
  end if;

  if new.status = 'quero_jogar' then
    if tg_op = 'UPDATE' or new.posicao_fila is null then
      select coalesce(max(j.posicao_fila), 0) + 1 into new.posicao_fila
      from public.jogos j
      where j.usuario_id = new.usuario_id and j.status = 'quero_jogar' and j.id <> new.id;
    end if;
  else
    new.posicao_fila := null;
  end if;
  return new;
end $$;

create trigger jogos_regras_do_status before insert or update on public.jogos
  for each row execute function public.regras_do_status();

create trigger jogos_atualizado_em before update on public.jogos
  for each row execute function public.tocar_atualizado_em();

-- ───────────── Sessões e histórico ─────────────

create table public.sessoes (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  jogo_id uuid not null references public.jogos (id) on delete cascade,
  jogado_em date not null default public.hoje_sp(),
  minutos integer not null check (minutos > 0 and minutos <= 24 * 60),
  anotacao text not null default '',
  criado_em timestamptz not null default now()
);

create index sessoes_jogo on public.sessoes (jogo_id, jogado_em desc);

-- Mudanças de status, para a Linha do tempo (gravadas por gatilho).
create table public.historico_status (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  jogo_id uuid not null references public.jogos (id) on delete cascade,
  de public.status_jogo,
  para public.status_jogo not null,
  em timestamptz not null default now()
);

create index historico_jogo on public.historico_status (jogo_id, em desc);

create function public.registrar_historico() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.historico_status (usuario_id, jogo_id, de, para)
    values (new.usuario_id, new.id, case when tg_op = 'UPDATE' then old.status end, new.status);
  end if;
  return null;
end $$;

create trigger jogos_historico after insert or update of status on public.jogos
  for each row execute function public.registrar_historico();

-- ───────────── View da biblioteca ─────────────
-- security_invoker: a view respeita o RLS de quem consulta.

create view public.v_jogos with (security_invoker = true) as
select
  j.id, j.catalogo_id, c.titulo, c.ano, c.estudio, c.generos, c.capa_url, c.duracao_media_min,
  j.plataforma_id, p.nome as plataforma_nome,
  j.status, j.prioridade, j.posicao_fila, j.nota, j.minutos_jogados,
  j.iniciado_em, j.concluido_em, j.anotacoes, j.criado_em, j.atualizado_em
from public.jogos j
join public.catalogo c on c.id = j.catalogo_id
join public.plataformas p on p.id = j.plataforma_id;

-- ───────────── Segurança (RLS) ─────────────

alter table public.perfis enable row level security;
alter table public.plataformas enable row level security;
alter table public.usuario_plataformas enable row level security;
alter table public.catalogo enable row level security;
alter table public.jogos enable row level security;
alter table public.sessoes enable row level security;
alter table public.historico_status enable row level security;

create policy "perfil: o próprio" on public.perfis
  for all to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "plataformas: leitura" on public.plataformas
  for select to authenticated using (true);

create policy "minhas plataformas" on public.usuario_plataformas
  for all to authenticated using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));

create policy "catálogo: leitura" on public.catalogo
  for select to authenticated using (true);

create policy "meus jogos" on public.jogos
  for all to authenticated using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));

-- Sessões só para jogos do próprio usuário.
create policy "minhas sessões" on public.sessoes
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (
    usuario_id = (select auth.uid())
    and exists (select 1 from public.jogos j where j.id = jogo_id and j.usuario_id = (select auth.uid()))
  );

-- O histórico é só leitura para o app (quem grava é o gatilho).
create policy "meu histórico" on public.historico_status
  for select to authenticated using (usuario_id = (select auth.uid()));

-- O catálogo e o histórico não são gravados direto pelo app.
revoke insert, update, delete on public.catalogo from anon, authenticated;
revoke insert, update, delete on public.historico_status from anon, authenticated;
revoke insert, update, delete on public.plataformas from anon, authenticated;
