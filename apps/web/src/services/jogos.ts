"use client";

import {
  historicoSchema,
  jogoSchema,
  montarLinhaDoTempo,
  plataformaSchema,
  sessaoSchema,
  type Data,
  type ItemLinhaDoTempo,
  type JogoLinha,
  type Plataforma,
  type Prioridade,
  type Status,
} from "@savepoint/core";
import { z } from "zod";
import { erroDeDados } from "@/lib/erros";
import { supabaseNavegador } from "@/lib/supabase/client";

/** Jogo da biblioteca, como o app usa. */
export interface Jogo {
  id: string;
  catalogoId: string;
  /** Id do jogo no IGDB. */
  idExterno: number;
  titulo: string;
  ano: number | null;
  estudio: string | null;
  generos: string[];
  capaUrl: string | null;
  duracaoMediaMin: number | null;
  plataformaId: string;
  plataformaNome: string;
  status: Status;
  prioridade: Prioridade | null;
  posicaoFila: number | null;
  nota: number | null;
  minutosJogados: number;
  iniciadoEm: Data | null;
  concluidoEm: Data | null;
  anotacoes: string;
  criadoEm: string;
  atualizadoEm: string;
  /** Dia da última sessão registrada. */
  ultimaSessaoEm: Data | null;
  /** A conclusão foi preenchida com o dia do cadastro e precisa ser conferida. */
  revisarConclusao: boolean;
}

/** O que dá para mudar num jogo pela tela de Detalhes. */
export interface CamposEditaveis {
  status: Status;
  prioridade: Prioridade | null;
  nota: number | null;
  minutosJogados: number;
  plataformaId: string;
  iniciadoEm: Data | null;
  concluidoEm: Data | null;
  anotacoes: string;
  revisarConclusao: boolean;
}

export function deLinha(l: JogoLinha): Jogo {
  return {
    id: l.id,
    catalogoId: l.catalogo_id,
    idExterno: l.id_externo,
    titulo: l.titulo,
    ano: l.ano,
    estudio: l.estudio,
    generos: l.generos,
    capaUrl: l.capa_url,
    duracaoMediaMin: l.duracao_media_min,
    plataformaId: l.plataforma_id,
    plataformaNome: l.plataforma_nome,
    status: l.status,
    prioridade: l.prioridade,
    posicaoFila: l.posicao_fila,
    nota: l.nota,
    minutosJogados: l.minutos_jogados,
    iniciadoEm: l.iniciado_em,
    concluidoEm: l.concluido_em,
    anotacoes: l.anotacoes,
    criadoEm: l.criado_em,
    atualizadoEm: l.atualizado_em,
    ultimaSessaoEm: l.ultima_sessao_em,
    revisarConclusao: l.revisar_conclusao,
  };
}

const COLUNAS: Record<keyof CamposEditaveis, string> = {
  status: "status",
  prioridade: "prioridade",
  nota: "nota",
  minutosJogados: "minutos_jogados",
  plataformaId: "plataforma_id",
  iniciadoEm: "iniciado_em",
  concluidoEm: "concluido_em",
  anotacoes: "anotacoes",
  revisarConclusao: "revisar_conclusao",
};

export function paraColunas(campos: Partial<CamposEditaveis>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(campos).map(([k, v]) => [COLUNAS[k as keyof CamposEditaveis], v]));
}

export async function listarJogos(): Promise<Jogo[]> {
  const { data, error } = await supabaseNavegador().from("v_jogos").select("*").order("titulo");
  if (error) throw erroDeDados(error, "Não foi possível carregar a biblioteca.");
  return z.array(jogoSchema).parse(data).map(deLinha);
}

export async function obterJogo(id: string): Promise<Jogo | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const { data, error } = await supabaseNavegador().from("v_jogos").select("*").eq("id", id).maybeSingle();
  if (error) throw erroDeDados(error, "Não foi possível carregar o jogo.");
  return data ? deLinha(jogoSchema.parse(data)) : null;
}

/** Atualiza e devolve o jogo como ficou no banco (o gatilho ajusta datas e fila). */
export async function atualizarJogo(id: string, campos: Partial<CamposEditaveis>): Promise<Jogo> {
  const { error } = await supabaseNavegador().from("jogos").update(paraColunas(campos)).eq("id", id);
  if (error) {
    if (error.code === "23505") throw erroDeDados({ code: "P0001", message: "Esse jogo já está na sua toca nessa plataforma." }, "");
    throw erroDeDados(error, "Não foi possível salvar a mudança.");
  }
  const jogo = await obterJogo(id);
  if (!jogo) throw erroDeDados({ code: "P0002", message: "Esse jogo não está mais na sua toca." }, "");
  return jogo;
}

export async function removerJogo(id: string): Promise<void> {
  const { error } = await supabaseNavegador().from("jogos").delete().eq("id", id);
  if (error) throw erroDeDados(error, "Não foi possível remover o jogo.");
}

export async function listarPlataformas(): Promise<Plataforma[]> {
  const { data, error } = await supabaseNavegador().from("plataformas").select("id, nome").order("ordem");
  if (error) throw erroDeDados(error, "Não foi possível carregar as plataformas.");
  return z.array(plataformaSchema).parse(data);
}

export async function carregarLinhaDoTempo(jogoId: string): Promise<ItemLinhaDoTempo[]> {
  const cliente = supabaseNavegador();
  const [historico, sessoes] = await Promise.all([
    cliente.from("historico_status").select("de, para, em").eq("jogo_id", jogoId),
    cliente.from("sessoes").select("id, jogo_id, jogado_em, minutos, anotacao, criado_em").eq("jogo_id", jogoId),
  ]);
  if (historico.error) throw erroDeDados(historico.error, "Não foi possível carregar a linha do tempo.");
  if (sessoes.error) throw erroDeDados(sessoes.error, "Não foi possível carregar a linha do tempo.");
  return montarLinhaDoTempo(
    z.array(historicoSchema).parse(historico.data),
    z.array(sessaoSchema).parse(sessoes.data).map((s) => ({ id: s.id, jogadoEm: s.jogado_em, minutos: s.minutos, anotacao: s.anotacao, criadoEm: s.criado_em })),
  );
}

/** Salva a fila inteira (“Quero jogar”) na nova ordem. */
export async function reordenarFila(ids: readonly string[]): Promise<void> {
  const { error } = await supabaseNavegador().rpc("reordenar_fila", { p_ids: ids });
  if (error) throw erroDeDados(error, "Não foi possível salvar a ordem da fila.");
}
