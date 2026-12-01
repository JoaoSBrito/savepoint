import { STATUS, type Data, type Status } from "./tipos";

export interface JogoParaKanban {
  id: string;
  titulo: string;
  status: Status;
  posicaoFila: number | null;
  concluidoEm: Data | null;
  atualizadoEm: string;
  ultimaSessaoEm: Data | null;
}

/** Cards visíveis por coluna antes do “ver mais”. */
export const CARDS_POR_COLUNA = 8;

const recente = (j: JogoParaKanban) => (j.ultimaSessaoEm && j.ultimaSessaoEm > j.atualizadoEm.slice(0, 10) ? j.ultimaSessaoEm : j.atualizadoEm);

/**
 * Agrupa por status. Ordem dentro de cada coluna:
 * fila pela posição; jogando pelo que foi jogado por último;
 * concluído pelo zerado mais recente; pausado e abandonado pelo que foi mexido por último.
 */
export function agruparPorStatus<T extends JogoParaKanban>(jogos: readonly T[]): Record<Status, T[]> {
  const colunas = Object.fromEntries(STATUS.map((s) => [s, [] as T[]])) as Record<Status, T[]>;
  for (const j of jogos) colunas[j.status].push(j);
  colunas.quero_jogar.sort((a, b) => (a.posicaoFila ?? Infinity) - (b.posicaoFila ?? Infinity) || a.titulo.localeCompare(b.titulo, "pt-BR"));
  colunas.jogando.sort((a, b) => recente(b).localeCompare(recente(a)));
  colunas.concluido.sort((a, b) => (b.concluidoEm ?? "").localeCompare(a.concluidoEm ?? "") || recente(b).localeCompare(recente(a)));
  colunas.pausado.sort((a, b) => recente(b).localeCompare(recente(a)));
  colunas.abandonado.sort((a, b) => recente(b).localeCompare(recente(a)));
  return colunas;
}

/** Coloca `id` na posição de `alvo` (antes dele); sem alvo, vai para o fim. */
export function colocarAntesDe<T>(fila: readonly T[], id: T, alvo: T | null): T[] {
  const sem = fila.filter((x) => x !== id);
  if (alvo === null || alvo === id) return alvo === id ? [...fila] : [...sem, id];
  const i = sem.indexOf(alvo);
  return i < 0 ? [...sem, id] : [...sem.slice(0, i), id, ...sem.slice(i)];
}
