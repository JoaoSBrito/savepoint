import { aplicarStatus, type Data, type Status } from "@savepoint/core";
import type { CamposEditaveis, Jogo } from "@/services/jogos";

type CampoData = "iniciadoEm" | "concluidoEm";

/** Mudanças feitas na tela de Detalhes que ainda não foram salvas. */
export interface Rascunho {
  campos: Partial<CamposEditaveis>;
  /** Datas que a pessoa escolheu à mão (o status não mexe nelas). */
  datasManuais: readonly CampoData[];
}

export const RASCUNHO_VAZIO: Rascunho = { campos: {}, datasManuais: [] };

/** O jogo como aparece na tela: o salvo com as mudanças por cima. */
export const comRascunho = (jogo: Jogo, r: Rascunho): Jogo => ({ ...jogo, ...r.campos });

/** Só o que de fato difere do que está salvo. */
export function alteracoes(jogo: Jogo, r: Rascunho): Partial<CamposEditaveis> {
  return Object.fromEntries(Object.entries(r.campos).filter(([k, v]) => v !== jogo[k as keyof CamposEditaveis])) as Partial<CamposEditaveis>;
}

export function editarNoRascunho(r: Rascunho, campos: Partial<CamposEditaveis>): Rascunho {
  const manuais = (["iniciadoEm", "concluidoEm"] as const).filter((k) => k in campos);
  const datasManuais = [...new Set([...r.datasManuais, ...manuais])];
  // Escolher a data de conclusão é conferir a data.
  const extra = "concluidoEm" in campos ? { revisarConclusao: false } : {};
  return { campos: { ...r.campos, ...campos, ...extra }, datasManuais };
}

/**
 * Mudar o status no rascunho sugere as datas com as mesmas regras do banco, a partir do que está salvo.
 * Voltar ao status salvo desfaz as datas sugeridas; datas escolhidas à mão nunca são trocadas.
 */
export function mudarStatusNoRascunho(jogo: Jogo, r: Rascunho, status: Status, hoje: Data): Rascunho {
  const manual = (k: CampoData) => r.datasManuais.includes(k);
  const base = {
    status: jogo.status,
    iniciadoEm: manual("iniciadoEm") ? (r.campos.iniciadoEm ?? null) : jogo.iniciadoEm,
    concluidoEm: manual("concluidoEm") ? (r.campos.concluidoEm ?? null) : jogo.concluidoEm,
    posicaoFila: jogo.posicaoFila,
  };
  const sugerido = aplicarStatus(base, status, hoje, 0);
  const campos: Partial<CamposEditaveis> = { ...r.campos, status };
  if (!manual("iniciadoEm")) campos.iniciadoEm = sugerido.iniciadoEm;
  if (!manual("concluidoEm")) campos.concluidoEm = sugerido.concluidoEm;
  return { ...r, campos };
}
