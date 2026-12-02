import type { Data, Status } from "./tipos";

/** O que muda num jogo quando o status muda (o banco aplica a mesma regra num gatilho). */
export interface CamposDeStatus {
  status: Status;
  iniciadoEm: Data | null;
  concluidoEm: Data | null;
  posicaoFila: number | null;
}

/**
 * Regras da mudança de status no dia a dia (o banco aplica a mesma regra num gatilho):
 * - começar um jogo da fila (Quero jogar → Jogando) preenche o início com hoje;
 * - “Concluído” preenche a conclusão com hoje;
 * - despausar ou retomar um jogo não inventa início (“não lembro” continua valendo);
 * - só “Quero jogar” tem posição na fila; ao entrar nela, o jogo vai para o fim.
 * Datas já preenchidas nunca são sobrescritas.
 */
export function aplicarStatus(atual: CamposDeStatus, novo: Status, hoje: Data, ultimaPosicaoDaFila: number): CamposDeStatus {
  if (atual.status === novo) return atual;
  const saiuDaFila = atual.status === "quero_jogar" && novo === "jogando";
  return {
    status: novo,
    iniciadoEm: atual.iniciadoEm ?? (saiuDaFila ? hoje : null),
    concluidoEm: novo === "concluido" ? (atual.concluidoEm ?? hoje) : atual.concluidoEm,
    posicaoFila: novo === "quero_jogar" ? ultimaPosicaoDaFila + 1 : null,
  };
}

/** Marcar como concluído é o momento de pedir a nota. */
export const pedeNota = (anterior: Status, novo: Status) => novo === "concluido" && anterior !== "concluido";
