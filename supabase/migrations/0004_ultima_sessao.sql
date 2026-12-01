-- Save Point · a view da biblioteca passa a trazer o dia da última sessão de cada jogo
-- (para o Início mostrar “último jogo ontem”).

create or replace view public.v_jogos with (security_invoker = true) as
select
  j.id, j.catalogo_id, c.titulo, c.ano, c.estudio, c.generos, c.capa_url, c.duracao_media_min,
  j.plataforma_id, p.nome as plataforma_nome,
  j.status, j.prioridade, j.posicao_fila, j.nota, j.minutos_jogados,
  j.iniciado_em, j.concluido_em, j.anotacoes, j.criado_em, j.atualizado_em,
  c.id_externo,
  (select max(s.jogado_em) from public.sessoes s where s.jogo_id = j.id) as ultima_sessao_em
from public.jogos j
join public.catalogo c on c.id = j.catalogo_id
join public.plataformas p on p.id = j.plataforma_id;
