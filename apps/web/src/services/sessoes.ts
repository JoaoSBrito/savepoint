"use client";

import type { NovaSessao, SessaoDoAno, Status } from "@savepoint/core";
import { z } from "zod";
import { erroDeDados } from "@/lib/erros";
import { supabaseNavegador } from "@/lib/supabase/client";

export interface ResultadoSessao {
  minutosJogados: number;
  status: Status;
}

/** Grava a sessão e soma o tempo no jogo (função registrar_sessao do banco). */
export async function registrarSessao(s: NovaSessao): Promise<ResultadoSessao> {
  const { data, error } = await supabaseNavegador().rpc("registrar_sessao", {
    p_jogo_id: s.jogoId,
    p_minutos: s.minutos,
    p_jogado_em: s.jogadoEm,
    p_anotacao: s.anotacao.trim(),
    p_zerou: s.zerou,
    p_nota: s.zerou ? s.nota : null,
  });
  if (error) throw erroDeDados(error, "Não foi possível salvar a sessão.");
  const r = z.object({ minutos_jogados: z.number().int(), status: z.string() }).parse(data);
  return { minutosJogados: r.minutos_jogados, status: r.status as Status };
}

/** Sessões de um ano (para as horas do resumo). */
export async function listarSessoesDoAno(ano: number): Promise<SessaoDoAno[]> {
  const { data, error } = await supabaseNavegador().from("sessoes").select("jogado_em, minutos").gte("jogado_em", `${ano}-01-01`).lte("jogado_em", `${ano}-12-31`);
  if (error) throw erroDeDados(error, "Não foi possível carregar as sessões.");
  return z.array(z.object({ jogado_em: z.string(), minutos: z.number().int() })).parse(data).map((l) => ({ jogadoEm: l.jogado_em, minutos: l.minutos }));
}

/** Todas as sessões (só dia e tempo), para as estatísticas. */
export async function listarTodasSessoes(): Promise<SessaoDoAno[]> {
  const { data, error } = await supabaseNavegador().from("sessoes").select("jogado_em, minutos");
  if (error) throw erroDeDados(error, "Não foi possível carregar as sessões.");
  return z.array(z.object({ jogado_em: z.string(), minutos: z.number().int() })).parse(data).map((l) => ({ jogadoEm: l.jogado_em, minutos: l.minutos }));
}
