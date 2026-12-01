-- Save Point · jogos de exemplo (opcional)
-- Para ver a Biblioteca e os Detalhes com dados antes da busca no IGDB (etapa 3).
-- Rode no SQL Editor do Supabase trocando o e-mail abaixo.
-- Para apagar tudo depois, rode o bloco “Apagar os exemplos” no fim deste arquivo.
-- Os exemplos usam id_externo negativo: assim nunca se misturam com jogos reais do IGDB.

do $$
declare
  v_usuario uuid := (select id from auth.users where email = 'SEU_EMAIL_AQUI');
  v_hk uuid;
begin
  if v_usuario is null then
    raise exception 'Usuário não encontrado: confira o e-mail na linha 9';
  end if;

  insert into public.catalogo (fonte, id_externo, titulo, ano, estudio, generos, plataformas, duracao_media_min) values
    ('igdb', -1, 'Hollow Knight', 2017, 'Team Cherry', '{Metroidvania,Ação}', '{pc,switch}', 1620),
    ('igdb', -2, 'Celeste', 2018, 'Maddy Makes Games', '{Plataforma}', '{pc,switch}', 480),
    ('igdb', -3, 'Hades II', 2025, 'Supergiant Games', '{Roguelike,Ação}', '{pc,switch}', 1500),
    ('igdb', -4, 'Sea of Stars', 2023, 'Sabotage Studio', '{RPG}', '{pc,switch}', 1800),
    ('igdb', -5, 'Disco Elysium', 2019, 'ZA/UM', '{RPG}', '{pc}', 1380),
    ('igdb', -6, 'A Short Hike', 2019, 'adamgryu', '{Aventura}', '{pc}', 120),
    ('igdb', -7, 'Outer Wilds', 2019, 'Mobius Digital', '{Exploração,Aventura}', '{pc}', 1320),
    ('igdb', -8, 'Stardew Valley', 2016, 'ConcernedApe', '{Simulação,RPG}', '{pc,switch}', 3180),
    ('igdb', -9, 'Tunic', 2022, 'Andrew Shouldice', '{Ação,Aventura}', '{pc,switch}', 720),
    ('igdb', -10, 'Elden Ring', 2022, 'FromSoftware', '{RPG,Ação}', '{playstation-5,pc}', 3300)
  on conflict (fonte, id_externo) do nothing;

  -- A fila entra primeiro, na ordem desejada (o gatilho numera as posições).
  insert into public.jogos (usuario_id, catalogo_id, plataforma_id, status, prioridade)
  select v_usuario, c.id, x.plataforma, 'quero_jogar', x.prioridade::public.prioridade_jogo
  from (values (-3, 'pc', 'alta', 1), (-4, 'switch', 'alta', 2), (-5, 'pc', 'media', 3), (-6, 'steam-deck', 'media', 4)) as x(ext, plataforma, prioridade, ordem)
  join public.catalogo c on c.fonte = 'igdb' and c.id_externo = x.ext
  order by x.ordem
  on conflict do nothing;

  insert into public.jogos (usuario_id, catalogo_id, plataforma_id, status, minutos_jogados, nota, iniciado_em, concluido_em, anotacoes)
  select v_usuario, c.id, x.plataforma, x.status::public.status_jogo, x.minutos, x.nota, x.inicio::date, x.fim::date, x.notas
  from (values
    (-1, 'pc', 'jogando', 1920, null, '2026-03-12', null, 'Parei na entrada da Cidade das Lágrimas.'),
    (-2, 'switch', 'jogando', 1080, null, '2026-10-02', null, ''),
    (-7, 'pc', 'concluido', 1320, 5, '2026-10-01', '2026-11-04', 'Que final.'),
    (-8, 'pc', 'concluido', 3840, 4, '2026-01-10', '2026-04-22', ''),
    (-9, 'switch', 'pausado', 540, null, '2026-07-01', null, 'Voltar quando tiver fôlego para os puzzles.'),
    (-10, 'playstation-5', 'abandonado', 840, 2, '2026-02-01', null, 'Não era o momento.')
  ) as x(ext, plataforma, status, minutos, nota, inicio, fim, notas)
  join public.catalogo c on c.fonte = 'igdb' and c.id_externo = x.ext
  on conflict do nothing;

  -- Duas sessões no Hollow Knight, para a Linha do tempo.
  select j.id into v_hk from public.jogos j join public.catalogo c on c.id = j.catalogo_id
  where j.usuario_id = v_usuario and c.id_externo = -1;
  if not exists (select 1 from public.sessoes where jogo_id = v_hk) then
    insert into public.sessoes (usuario_id, jogo_id, jogado_em, minutos, anotacao) values
      (v_usuario, v_hk, '2026-11-24', 90, 'Explorei o Abismo, sem chefe.'),
      (v_usuario, v_hk, '2026-11-29', 120, 'Finalmente passei da Hornet na Colmeia.');
  end if;
end $$;

-- ───────────── Apagar os exemplos ─────────────
-- delete from public.jogos where catalogo_id in (select id from public.catalogo where id_externo < 0);
-- delete from public.catalogo where id_externo < 0;
