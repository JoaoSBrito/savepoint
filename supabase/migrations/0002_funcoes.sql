-- Save Point · funções chamadas pelo app (RPC)
-- Cada uma grava tudo o que precisa numa única transação.
-- Erros com código P0001/P0002 têm mensagens prontas para mostrar ao usuário.

-- ───────────── adicionar_jogo ─────────────
-- Guarda (ou atualiza) o jogo no catálogo e o coloca na biblioteca do usuário.
-- p_catalogo: { id_externo, titulo, ano, estudio, generos[], plataformas[], capa_url, duracao_media_min }
create function public.adicionar_jogo(
  p_catalogo jsonb,
  p_plataforma_id text,
  p_status public.status_jogo default 'quero_jogar',
  p_prioridade public.prioridade_jogo default null,
  p_iniciado_em date default null,
  p_minutos integer default 0
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_usuario uuid := auth.uid();
  v_catalogo uuid;
  v_jogo uuid;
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
    insert into public.jogos (usuario_id, catalogo_id, plataforma_id, status, prioridade, iniciado_em, minutos_jogados)
    values (
      v_usuario, v_catalogo, p_plataforma_id, p_status,
      case when p_status = 'quero_jogar' then p_prioridade end,
      p_iniciado_em, coalesce(p_minutos, 0)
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

-- ───────────── registrar_sessao ─────────────
-- Grava a sessão e soma os minutos no jogo.
-- Jogar algo que estava na fila, pausado ou abandonado o coloca em “Jogando”.
-- Com p_zerou, o jogo vai para “Concluído” com a nota informada.
-- Início e conclusão vazios recebem a data da sessão.
create function public.registrar_sessao(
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
    -- As datas seguem o dia da sessão (ex.: “zerei ontem”).
    iniciado_em = coalesce(j.iniciado_em, v_data),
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

-- ───────────── reordenar_fila ─────────────
-- Recebe a fila inteira (“Quero jogar”) na nova ordem.
create function public.reordenar_fila(p_ids uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  v_na_fila integer;
begin
  select count(*) into v_na_fila from public.jogos where status = 'quero_jogar';

  if coalesce(array_length(p_ids, 1), 0) <> v_na_fila
     or (select count(distinct x) from unnest(p_ids) x) <> v_na_fila
     or exists (
       select 1 from unnest(p_ids) x
       where not exists (select 1 from public.jogos j where j.id = x and j.status = 'quero_jogar')
     ) then
    raise exception 'A fila mudou enquanto você reordenava. Recarregue e tente de novo.' using errcode = 'P0001';
  end if;

  update public.jogos j set posicao_fila = o.posicao
  from unnest(p_ids) with ordinality as o(id, posicao)
  where j.id = o.id;
end $$;

-- ───────────── Permissões ─────────────

revoke execute on function public.adicionar_jogo(jsonb, text, public.status_jogo, public.prioridade_jogo, date, integer) from public, anon;
revoke execute on function public.registrar_sessao(uuid, integer, date, text, boolean, smallint) from public, anon;
revoke execute on function public.reordenar_fila(uuid[]) from public, anon;
grant execute on function public.adicionar_jogo(jsonb, text, public.status_jogo, public.prioridade_jogo, date, integer) to authenticated;
grant execute on function public.registrar_sessao(uuid, integer, date, text, boolean, smallint) to authenticated;
grant execute on function public.reordenar_fila(uuid[]) to authenticated;
