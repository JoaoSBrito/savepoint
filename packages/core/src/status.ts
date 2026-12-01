import type { Data, Status } from "./tipos";

/** O que muda num jogo quando o status muda (o banco aplica a mesma regra num gatilho). */
export interface CamposDeStatus {
  status: Status;
  iniciadoEm: Data | null;
  concluidoEm: Data | null;
  posicaoFila: number | null;
}

/**
 * Regras da mudança de status:
 * - primeira vez em “Jogando” (ou direto em “Concluído”) preenche a data de início;
 * - “Concluído” preenche a data de conclusão;
 * - só “Quero jogar” tem posição na fila; ao entrar nela, o jogo vai para o fim.
 * Datas já preenchidas nunca são sobrescritas.
 */
export function aplicarStatus(atual: CamposDeStatus, novo: Status, hoje: Data, ultimaPosicaoDaFila: number): CamposDeStatus {
  if (atual.status === novo) return atual;
  const comecou = novo === "jogando" || novo === "concluido";
  return {
    status: novo,
    iniciadoEm: atual.iniciadoEm ?? (comecou ? hoje : null),
    concluidoEm: novo === "concluido" ? (atual.concluidoEm ?? hoje) : atual.concluidoEm,
    posicaoFila: novo === "quero_jogar" ? ultimaPosicaoDaFila + 1 : null,
  };
}

/** Marcar como concluído é o momento de pedir a nota. */
export const pedeNota = (anterior: Status, novo: Status) => novo === "concluido" && anterior !== "concluido";
