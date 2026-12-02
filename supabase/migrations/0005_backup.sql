-- Save Point · backup
-- • perfis.ultimo_backup_em: quando o último backup foi exportado (para lembrar de fazer outro);
-- • importar_backup: importa um backup JSON numa única transação, mesclando ou substituindo.

alter table public.perfis add column ultimo_backup_em timestamptz;

-- p_dados: o backup inteiro (formato "savepoint-backup", versão 1; validado também no app).
-- p_substituir: true apaga a biblioteca atual antes; false só acrescenta o que ainda não existe.
create function public.importar_backup(p_dados jsonb, p_substituir boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_usuario uuid := auth.uid();
  v_jogo jsonb;
  v_cat jsonb;
  v_catalogo uuid;
  v_novo uuid;
  v_importados integer := 0;
  v_ignorados integer := 0;
  v_sessoes integer := 0;
  v_linhas integer;
begin
  if v_usuario is null then
    raise exception 'Entre na sua conta para importar' using errcode = '42501';
  end if;
  if p_dados ->> 'formato' is distinct from 'savepoint-backup' or (p_dados ->> 'versao')::int is distinct from 1 then
    raise exception 'Esse arquivo não parece um backup do Save Point' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_dados -> 'jogos') <> 'array' or jsonb_array_length(p_dados -> 'jogos') > 5000 then
    raise exception 'O backup tem um formato inesperado' using errcode = 'P0001';
  end if;

  if p_substituir then
    delete from public.jogos where usuario_id = v_usuario;
    delete from public.usuario_plataformas where usuario_id = v_usuario;
    update public.perfis set
      tema = coalesce((p_dados -> 'perfil' ->> 'tema')::public.tema_app, tema),
      meta_anual = (p_dados -> 'perfil' ->> 'meta_anual')::integer
    where id = v_usuario;
  end if;

  insert into public.usuario_plataformas (usuario_id, plataforma_id)
  select v_usuario, p.id
  from jsonb_array_elements_text(coalesce(p_dados -> 'plataformas', '[]')) x
  join public.plataformas p on p.id = x
  on conflict do nothing;

  for v_jogo in select * from jsonb_array_elements(p_dados -> 'jogos') loop
    v_cat := v_jogo -> 'catalogo';
    if not exists (select 1 from public.plataformas where id = v_jogo ->> 'plataforma_id')
       or coalesce(trim(v_cat ->> 'titulo'), '') = '' or (v_cat ->> 'id_externo') is null then
      v_ignorados := v_ignorados + 1;
      continue;
    end if;

    insert into public.catalogo as c (fonte, id_externo, titulo, ano, estudio, generos, plataformas, capa_url, duracao_media_min)
    values (
      'igdb', (v_cat ->> 'id_externo')::bigint, trim(v_cat ->> 'titulo'), (v_cat ->> 'ano')::smallint, nullif(trim(v_cat ->> 'estudio'), ''),
      coalesce(array(select jsonb_array_elements_text(v_cat -> 'generos')), '{}'),
      coalesce(array(select jsonb_array_elements_text(v_cat -> 'plataformas')), '{}'),
      case when v_cat ->> 'capa_url' like 'https://images.igdb.com/%' then v_cat ->> 'capa_url' end,
      (v_cat ->> 'duracao_media_min')::integer
    )
    -- Um jogo que já está no catálogo mantém os dados de lá (vieram do IGDB).
    on conflict (fonte, id_externo) do update set atualizado_em = c.atualizado_em
    returning c.id into v_catalogo;

    v_novo := null;
    insert into public.jogos (usuario_id, catalogo_id, plataforma_id, status, prioridade, posicao_fila, nota, minutos_jogados, iniciado_em, concluido_em, anotacoes, criado_em)
    values (
      v_usuario, v_catalogo, v_jogo ->> 'plataforma_id',
      (v_jogo ->> 'status')::public.status_jogo,
      (v_jogo ->> 'prioridade')::public.prioridade_jogo,
      case when v_jogo ->> 'status' = 'quero_jogar' then (v_jogo ->> 'posicao_fila')::integer end,
      (v_jogo ->> 'nota')::smallint,
      greatest(0, coalesce((v_jogo ->> 'minutos_jogados')::integer, 0)),
      (v_jogo ->> 'iniciado_em')::date,
      (v_jogo ->> 'concluido_em')::date,
      coalesce(v_jogo ->> 'anotacoes', ''),
      coalesce((v_jogo ->> 'criado_em')::timestamptz, now())
    )
    on conflict (usuario_id, catalogo_id, plataforma_id) do nothing
    returning id into v_novo;

    if v_novo is null then
      v_ignorados := v_ignorados + 1;
      continue;
    end if;
    v_importados := v_importados + 1;

    insert into public.sessoes (usuario_id, jogo_id, jogado_em, minutos, anotacao)
    select v_usuario, v_novo, (s ->> 'jogado_em')::date, (s ->> 'minutos')::integer, coalesce(s ->> 'anotacao', '')
    from jsonb_array_elements(coalesce(v_jogo -> 'sessoes', '[]')) s
    where (s ->> 'minutos')::integer between 1 and 1440;
    get diagnostics v_linhas = row_count;
    v_sessoes := v_sessoes + v_linhas;

    -- O histórico do backup substitui a entrada automática criada agora.
    if jsonb_array_length(coalesce(v_jogo -> 'historico', '[]')) > 0 then
      delete from public.historico_status where jogo_id = v_novo;
      insert into public.historico_status (usuario_id, jogo_id, de, para, em)
      select v_usuario, v_novo, (h ->> 'de')::public.status_jogo, (h ->> 'para')::public.status_jogo, (h ->> 'em')::timestamptz
      from jsonb_array_elements(v_jogo -> 'historico') h;
    end if;
  end loop;

  return jsonb_build_object('importados', v_importados, 'ignorados', v_ignorados, 'sessoes', v_sessoes);
exception
  when invalid_text_representation or datetime_field_overflow or invalid_datetime_format or check_violation then
    raise exception 'O backup tem dados inválidos. Nada foi alterado.' using errcode = 'P0001';
end $$;

revoke execute on function public.importar_backup(jsonb, boolean) from public, anon;
grant execute on function public.importar_backup(jsonb, boolean) to authenticated;
