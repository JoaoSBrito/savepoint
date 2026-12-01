import { STATUS, type Prioridade, type Status } from "./tipos";

/** O mínimo de um jogo que filtros e ordenação precisam. */
export interface JogoParaLista {
  id: string;
  titulo: string;
  status: Status;
  prioridade: Prioridade | null;
  plataformaId: string;
  generos: readonly string[];
  minutosJogados: number;
  posicaoFila: number | null;
  atualizadoEm: string;
}

export interface FiltrosBiblioteca {
  status: Status | null;
  plataforma: string | null;
  genero: string | null;
  prioridade: Prioridade | null;
  busca: string;
}

export const FILTROS_VAZIOS: FiltrosBiblioteca = { status: null, plataforma: null, genero: null, prioridade: null, busca: "" };

export const ORDENACOES = ["prioridade", "nome", "recentes", "horas"] as const;
export type Ordenacao = (typeof ORDENACOES)[number];

export const NOME_DA_ORDENACAO: Record<Ordenacao, string> = {
  prioridade: "Prioridade",
  nome: "Nome",
  recentes: "Mexidos por último",
  horas: "Mais horas",
};

/** Sem acento e em minúsculas, para a busca achar “pokemon” em “Pokémon”. */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function filtrarJogos<T extends JogoParaLista>(jogos: readonly T[], f: FiltrosBiblioteca): T[] {
  const termo = normalizar(f.busca);
  return jogos.filter(
    (j) =>
      (!f.status || j.status === f.status) &&
      (!f.plataforma || j.plataformaId === f.plataforma) &&
      (!f.genero || j.generos.includes(f.genero)) &&
      (!f.prioridade || j.prioridade === f.prioridade) &&
      (!termo || normalizar(j.titulo).includes(termo)),
  );
}

const PESO_PRIORIDADE: Record<Prioridade, number> = { alta: 3, media: 2, baixa: 1 };
/** Na ordem por prioridade: o que está em andamento vem antes da fila, e o que já acabou, por último. */
const PESO_STATUS: Record<Status, number> = { jogando: 0, quero_jogar: 1, pausado: 2, concluido: 3, abandonado: 4 };

const porNome = (a: JogoParaLista, b: JogoParaLista) => a.titulo.localeCompare(b.titulo, "pt-BR", { sensitivity: "base" });

export function ordenarJogos<T extends JogoParaLista>(jogos: readonly T[], ordem: Ordenacao): T[] {
  const lista = [...jogos];
  switch (ordem) {
    case "nome":
      return lista.sort(porNome);
    case "recentes":
      return lista.sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm) || porNome(a, b));
    case "horas":
      return lista.sort((a, b) => b.minutosJogados - a.minutosJogados || porNome(a, b));
    case "prioridade":
      return lista.sort(
        (a, b) =>
          PESO_STATUS[a.status] - PESO_STATUS[b.status] ||
          (b.prioridade ? PESO_PRIORIDADE[b.prioridade] : 0) - (a.prioridade ? PESO_PRIORIDADE[a.prioridade] : 0) ||
          (a.posicaoFila ?? Infinity) - (b.posicaoFila ?? Infinity) ||
          porNome(a, b),
      );
  }
}

/** Quantos jogos há em cada status (para os chips de filtro). */
export function contarPorStatus(jogos: readonly JogoParaLista[]): Record<Status, number> {
  const contagem = Object.fromEntries(STATUS.map((s) => [s, 0])) as Record<Status, number>;
  for (const j of jogos) contagem[j.status] += 1;
  return contagem;
}

/** Gêneros presentes na biblioteca, em ordem alfabética. */
export function generosDaBiblioteca(jogos: readonly JogoParaLista[]): string[] {
  return [...new Set(jogos.flatMap((j) => j.generos))].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

/** Há algum filtro ligado? */
export const temFiltro = (f: FiltrosBiblioteca) =>
  Boolean(f.status || f.plataforma || f.genero || f.prioridade || f.busca.trim());
