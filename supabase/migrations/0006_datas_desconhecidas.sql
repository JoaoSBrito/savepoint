-- Save Point · datas desconhecidas (“Não lembro”)
--
-- O banco para de inventar datas:
-- • ao cadastrar ou importar um jogo, valem as datas informadas (inclusive “sem data”);
-- • no dia a dia, só começar um jogo da fila (Quero jogar → Jogando) preenche o início com hoje,
--   e só concluir preenche a conclusão. Despausar ou retomar um abandonado não inventa início;
-- • a função adicionar_jogo passa a receber a data de conclusão e a nota.
--
-- E corrige os jogos já cadastrados como Concluído: o início inventado é apagado, e a conclusão
-- igual ao dia do cadastro fica marcada para revisão (o app mostra quais são).

-- ───────────── Marca de revisão ─────────────

alter table public.jogos add column revisar_conclusao boolean not null default false;

-- ───────────── Regras do status ─────────────

create or replace function public.regras_do_status() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.status is distinct from old.status then
      -- Começar um jogo da fila: o início é hoje (se não foi informado).
      if old.status = 'quero_jogar' and new.status = 'jogando' and new.iniciado_em is null then
        new.iniciado_em := public.hoje_sp();
      end if;
      -- Concluir: a conclusão é hoje (se não foi informada).
      if new.status = 'concluido' and new.concluido_em is null then
        new.concluido_em := public.hoje_sp();
      end if;
    end if;
    -- Mexeu na data de conclusão: ela foi conferida.
    if new.concluido_em is distinct from old.concluido_em then
      new.revisar_conclusao := false;
    end if;
  end if;

  -- Fila: entrar põe o jogo no fim; sair limpa a posição.
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    if new.status = 'quero_jogar' then
      if tg_op = 'UPDATE' or new.posicao_fila is null then
        select coalesce(max(j.posicao_fila), 0) + 1 into new.posicao_fila
        from public.jogos j
        where j.usuario_id = new.usuario_id and j.status = 'quero_jogar' and j.id <> new.id;
      end if;
    else
      new.posicao_fila := null;
    end if;
  end if;
  return new;
end $$;

-- ───────────── Histórico com a data real ─────────────

-- Meio-dia em São Paulo do dia informado (para eventos que só têm data).
create function public.momento_do_dia(p_dia date) returns timestamptz
language sql immutable set search_path = '' as $$
  select (p_dia + time '12:00') at time zone 'America/Sao_Paulo'
$$;

-- Ao cadastrar, a entrada na toca fica na data real (conclusão de um jogo zerado, início de um em andamento).
create or replace function public.registrar_historico() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_dia date;
begin
  if tg_op = 'INSERT' then
    v_dia := case new.status when 'concluido' then new.concluido_em when 'quero_jogar' then null else new.iniciado_em end;
    insert into public.historico_status (usuario_id, jogo_id, de, para, em)
    values (new.usuario_id, new.id, null, new.status, coalesce(public.momento_do_dia(v_dia), now()));
  elsif new.status is distinct from old.status then
    insert into public.historico_status (usuario_id, jogo_id, de, para)
    values (new.usuario_id, new.id, old.status, new.status);
  end if;
  return null;
end $$;

-- Corrigiu a conclusão de um jogo que entrou já zerado: a entrada na Linha do tempo acompanha.
create function public.acompanhar_conclusao() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.concluido_em is not null and new.concluido_em is distinct from old.concluido_em then
    update public.historico_status
    set em = public.momento_do_dia(new.concluido_em)
    where jogo_id = new.id and de is null and para = 'concluido';
  end if;
  return null;
end $$;

create trigger jogos_acompanhar_conclusao after update of concluido_em on public.jogos
  for each row execute function public.acompanhar_conclusao();

-- ───────────── View da biblioteca ─────────────

create or replace view public.v_jogos with (security_invoker = true) as
select
  j.id, j.catalogo_id, c.titulo, c.ano, c.estudio, c.generos, c.capa_url, c.duracao_media_min,
  j.plataforma_id, p.nome as plataforma_nome,
  j.status, j.prioridade, j.posicao_fila, j.nota, j.minutos_jogados,
  j.iniciado_em, j.concluido_em, j.anotacoes, j.criado_em, j.atualizado_em,
  c.id_externo,
  (select max(s.jogado_em) from public.sessoes s where s.jogo_id = j.id) as ultima_sessao_em,
  j.revisar_conclusao
from public.jogos j
join public.catalogo c on c.id = j.catalogo_id
join public.plataformas p on p.id = j.plataforma_id;

-- ───────────── adicionar_jogo (com conclusão e nota) ─────────────

drop function public.adicionar_jogo(jsonb, text, public.status_jogo, public.prioridade_jogo, date, integer);

create function public.adicionar_jogo(
  p_catalogo jsonb,
  p_plataforma_id text,
  p_status public.status_jogo default 'quero_jogar',
  p_prioridade public.prioridade_jogo default null,
  p_iniciado_em date default null,
  p_minutos integer default 0,
  p_concluido_em date default null,
  p_nota smallint default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_usuario uuid := auth.uid();
  v_catalogo uuid;
  v_jogo uuid;
  v_hoje date := public.hoje_sp();
begin
  if v_usuario is null then
    raise exception 'Entre na sua conta para adicionar jogos' using errcode = '42501';
  end if;
  if coalesce(trim(p_catalogo ->> 'titulo'), '') = '' or (p_catalogo ->> 'id_externo') is null then
    raise exception 'Dados do jogo incompletos' using errcode = '22023';
  end if;
  if coalesce(p_minutos, 0) < 0 then
    raise exception 'As horas jogadas não podem ser negativas' using errcode = 'P0001';
  end if;
  if p_status = 'concluido' and p_concluido_em is null then
    raise exception 'Informe quando você zerou o jogo' using errcode = 'P0001';
  end if;
  if p_iniciado_em > v_hoje or p_concluido_em > v_hoje then
    raise exception 'As datas não podem estar no futuro' using errcode = 'P0001';
  end if;
  if p_concluido_em < p_iniciado_em then
    raise exception 'A data em que você zerou está antes da data em que começou' using errcode = 'P0001';
  end if;
  if p_nota is not null and p_nota not between 1 and 5 then
    raise exception 'A nota vai de 1 a 5 corações' using errcode = 'P0001';
  end if;

  insert into public.catalogo as c (fonte, id_externo, titulo, ano, estudio, generos, plataformas, capa_url, duracao_media_min, atualizado_em)
  values (
    'igdb',
    (p_catalogo ->> 'id_externo')::bigint,
    trim(p_catalogo ->> 'titulo'),
    (p_catalogo ->> 'ano')::smallint,
    nullif(trim(p_catalogo ->> 'estudio'), ''),
    coalesce(array(select jsonb_array_elements_text(p_catalogo -> 'generos')), '{}'),
    coalesce(array(select jsonb_array_elements_text(p_catalogo -> 'plataformas')), '{}'),
    p_catalogo ->> 'capa_url',
    (p_catalogo ->> 'duracao_media_min')::integer,
    now()
  )
  on conflict (fonte, id_externo) do update set
    titulo = excluded.titulo,
    ano = excluded.ano,
    estudio = excluded.estudio,
    generos = excluded.generos,
    plataformas = excluded.plataformas,
    capa_url = excluded.capa_url,
    duracao_media_min = excluded.duracao_media_min,
    atualizado_em = now()
  returning c.id into v_catalogo;

  begin
    insert into public.jogos (usuario_id, catalogo_id, plataforma_id, status, prioridade, iniciado_em, concluido_em, nota, minutos_jogados)
    values (
      v_usuario, v_catalogo, p_plataforma_id, p_status,
      case when p_status = 'quero_jogar' then p_prioridade end,
      case when p_status <> 'quero_jogar' then p_iniciado_em end,
      case when p_status = 'concluido' then p_concluido_em end,
      case when p_status = 'concluido' then p_nota end,
      case when p_status = 'quero_jogar' then 0 else coalesce(p_minutos, 0) end
    )
    returning id into v_jogo;
  exception
    when unique_violation then
      raise exception 'Esse jogo já está na sua toca nessa plataforma' using errcode = 'P0001';
    when foreign_key_violation then
      raise exception 'Plataforma desconhecida' using errcode = '22023';
  end;

  return v_jogo;
end $$;

revoke execute on function public.adicionar_jogo(jsonb, text, public.status_jogo, public.prioridade_jogo, date, integer, date, smallint) from public, anon;
grant execute on function public.adicionar_jogo(jsonb, text, public.status_jogo, public.prioridade_jogo, date, integer, date, smallint) to authenticated;

-- ───────────── registrar_sessao: só inventa o início se o jogo saiu da fila ─────────────

create or replace function public.registrar_sessao(
  p_jogo_id uuid,
  p_minutos integer,
  p_jogado_em date default null,
  p_anotacao text default '',
  p_zerou boolean default false,
  p_nota smallint default null
) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  v_minutos integer;
  v_status public.status_jogo;
  v_data date := coalesce(p_jogado_em, public.hoje_sp());
begin
  if p_minutos is null or p_minutos <= 0 or p_minutos > 24 * 60 then
    raise exception 'Informe um tempo entre 1 minuto e 24 horas' using errcode = 'P0001';
  end if;
  if p_nota is not null and p_nota not between 1 and 5 then
    raise exception 'A nota vai de 1 a 5 corações' using errcode = 'P0001';
  end if;

  update public.jogos j set
    minutos_jogados = j.minutos_jogados + p_minutos,
    status = case
      when p_zerou then 'concluido'::public.status_jogo
      when j.status in ('quero_jogar', 'pausado', 'abandonado') then 'jogando'::public.status_jogo
      else j.status
    end,
    nota = case when p_zerou then coalesce(p_nota, j.nota) else j.nota end,
    -- A primeira sessão de um jogo da fila marca o início; um início “não lembro” continua assim.
    iniciado_em = case when j.status = 'quero_jogar' then coalesce(j.iniciado_em, v_data) else j.iniciado_em end,
    concluido_em = case when p_zerou then coalesce(j.concluido_em, v_data) else j.concluido_em end
  where j.id = p_jogo_id
  returning j.minutos_jogados, j.status into v_minutos, v_status;

  if not found then
    raise exception 'Jogo não encontrado' using errcode = 'P0002';
  end if;

  insert into public.sessoes (jogo_id, jogado_em, minutos, anotacao)
  values (p_jogo_id, v_data, p_minutos, coalesce(trim(p_anotacao), ''));

  return jsonb_build_object('minutos_jogados', v_minutos, 'status', v_status);
end $$;

-- ───────────── Correção dos jogos já cadastrados ─────────────
-- Jogos que entraram na toca já como Concluído (a versão anterior preenchia as duas datas com o dia do cadastro):
-- • o início igual ao dia do cadastro foi inventado → vira “não lembro”;
-- • a conclusão igual ao dia do cadastro pode estar errada → fica marcada para revisão.

with cadastrados_zerados as (
  select j.id, (j.criado_em at time zone 'America/Sao_Paulo')::date as dia_do_cadastro
  from public.jogos j
  where exists (select 1 from public.historico_status h where h.jogo_id = j.id and h.de is null and h.para = 'concluido')
)
update public.jogos j set
  iniciado_em = case when j.iniciado_em = c.dia_do_cadastro then null else j.iniciado_em end,
  revisar_conclusao = j.status = 'concluido' and j.concluido_em = c.dia_do_cadastro
from cadastrados_zerados c
where j.id = c.id;
