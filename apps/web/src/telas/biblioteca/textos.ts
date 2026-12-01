import { formatarHoras, NOME_DA_PRIORIDADE } from "@savepoint/core";
import type { Jogo } from "@/services/jogos";

/** Linha de apoio do card: na fila mostra a prioridade; nos outros, as horas. */
export function metaDoJogo(j: Jogo): string {
  if (j.status === "quero_jogar") return j.prioridade ? `${j.plataformaNome} · prioridade ${NOME_DA_PRIORIDADE[j.prioridade].toLowerCase()}` : j.plataformaNome;
  return j.minutosJogados > 0 ? `${j.plataformaNome} · ${formatarHoras(j.minutosJogados)}` : j.plataformaNome;
}

export const totalDeJogos = (n: number) => (n === 1 ? "1 jogo na toca" : `${n} jogos na toca`);
