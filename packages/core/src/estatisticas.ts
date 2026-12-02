import { NOME_DO_STATUS, STATUS, type Data, type Status } from "./tipos";

export interface JogoParaEstatisticas {
  id: string;
  titulo: string;
  status: Status;
  plataformaId: string;
  plataformaNome: string;
  generos: readonly string[];
  minutosJogados: number;
  nota: number | null;
  iniciadoEm: Data | null;
  concluidoEm: Data | null;
}

export interface SessaoParaEstatisticas {
  jogadoEm: Data;
  minutos: number;
}

/** Ano escolhido, ou “desde sempre”. */
export type Periodo = number | "sempre";

const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Anos com algo para mostrar (zerados ou sessões), do mais recente ao mais antigo; o ano atual sempre entra. */
export function anosComDados(jogos: readonly JogoParaEstatisticas[], sessoes: readonly SessaoParaEstatisticas[], anoAtual: number): number[] {
  const anos = new Set<number>([anoAtual]);
  for (const j of jogos) if (j.concluidoEm) anos.add(Number(j.concluidoEm.slice(0, 4)));
  for (const s of sessoes) anos.add(Number(s.jogadoEm.slice(0, 4)));
  return [...anos].sort((a, b) => b - a);
}

const noPeriodo = (data: Data | null, p: Periodo) => Boolean(data) && (p === "sempre" || data!.startsWith(`${p}-`));

export interface Estatisticas<T extends JogoParaEstatisticas> {
  zerados: T[];
  /** No ano: soma das sessões; desde sempre: soma das horas de cada jogo. */
  minutos: number;
  sessoes: number;
  notaMedia: number | null;
  avaliados: number;
  /** Só para um ano: 12 meses com os jogos zerados em cada um. */
  porMes: { mes: string; jogos: T[] }[] | null;
  porAno: { ano: number; total: number }[];
  /** Toda a biblioteca, hoje. */
  porStatus: { status: Status; nome: string; total: number; fracao: number }[];
  porPlataforma: { id: string; nome: string; jogos: number; minutos: number }[];
  destaques: {
    maisLongo: T | null;
    generoFavorito: { nome: string; total: number } | null;
    melhorAvaliado: T | null;
    /** Média de dias entre começar e zerar. */
    diasParaZerar: number | null;
    /** Quantos jogos têm as duas datas (os de início “não lembro” ficam de fora). */
    baseDiasParaZerar: number;
  };
}

const diasEntre = (de: Data, ate: Data) => Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / 86_400_000);

export function calcularEstatisticas<T extends JogoParaEstatisticas>(jogos: readonly T[], sessoes: readonly SessaoParaEstatisticas[], periodo: Periodo): Estatisticas<T> {
  const zerados = jogos.filter((j) => j.status === "concluido" && noPeriodo(j.concluidoEm, periodo)).sort((a, b) => (b.concluidoEm ?? "").localeCompare(a.concluidoEm ?? ""));
  const sessoesNoPeriodo = sessoes.filter((s) => noPeriodo(s.jogadoEm, periodo));
  const minutos = periodo === "sempre" ? jogos.reduce((t, j) => t + j.minutosJogados, 0) : sessoesNoPeriodo.reduce((t, s) => t + s.minutos, 0);

  // Nota: no ano, os zerados do ano; desde sempre, todos os avaliados.
  const base = periodo === "sempre" ? jogos : zerados;
  const avaliados = base.filter((j) => j.nota !== null);
  const notaMedia = avaliados.length ? Math.round((avaliados.reduce((t, j) => t + (j.nota ?? 0), 0) / avaliados.length) * 10) / 10 : null;

  const porMes =
    periodo === "sempre"
      ? null
      : MESES_CURTOS.map((mes, i) => ({ mes, jogos: zerados.filter((j) => Number(j.concluidoEm!.slice(5, 7)) === i + 1).reverse() }));

  const contagemAno = new Map<number, number>();
  for (const j of jogos) if (j.status === "concluido" && j.concluidoEm) contagemAno.set(Number(j.concluidoEm.slice(0, 4)), (contagemAno.get(Number(j.concluidoEm.slice(0, 4))) ?? 0) + 1);
  const porAno = [...contagemAno.entries()].sort((a, b) => a[0] - b[0]).map(([ano, total]) => ({ ano, total }));

  const porStatus = STATUS.map((status) => {
    const total = jogos.filter((j) => j.status === status).length;
    return { status, nome: NOME_DO_STATUS[status], total, fracao: jogos.length ? total / jogos.length : 0 };
  });

  const plataformas = new Map<string, { id: string; nome: string; jogos: number; minutos: number }>();
  for (const j of jogos) {
    const p = plataformas.get(j.plataformaId) ?? { id: j.plataformaId, nome: j.plataformaNome, jogos: 0, minutos: 0 };
    p.jogos += 1;
    p.minutos += j.minutosJogados;
    plataformas.set(j.plataformaId, p);
  }
  const porPlataforma = [...plataformas.values()].sort((a, b) => b.jogos - a.jogos || b.minutos - a.minutos);

  // Destaques do período (desde sempre: a biblioteca toda).
  const candidatos = periodo === "sempre" ? jogos : zerados;
  const maisLongo = [...candidatos].filter((j) => j.minutosJogados > 0).sort((a, b) => b.minutosJogados - a.minutosJogados)[0] ?? null;
  const melhorAvaliado = [...candidatos].filter((j) => j.nota !== null).sort((a, b) => (b.nota ?? 0) - (a.nota ?? 0) || b.minutosJogados - a.minutosJogados)[0] ?? null;
  const generos = new Map<string, number>();
  for (const j of candidatos) for (const g of j.generos) generos.set(g, (generos.get(g) ?? 0) + 1);
  const [genero] = [...generos.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"));
  const duracoes = zerados.filter((j) => j.iniciadoEm && j.concluidoEm && j.concluidoEm >= j.iniciadoEm).map((j) => diasEntre(j.iniciadoEm!, j.concluidoEm!));

  return {
    zerados,
    minutos,
    sessoes: sessoesNoPeriodo.length,
    notaMedia,
    avaliados: avaliados.length,
    porMes,
    porAno,
    porStatus,
    porPlataforma,
    destaques: {
      maisLongo,
      generoFavorito: genero ? { nome: genero[0], total: genero[1] } : null,
      melhorAvaliado,
      diasParaZerar: duracoes.length ? Math.round(duracoes.reduce((t, d) => t + d, 0) / duracoes.length) : null,
      baseDiasParaZerar: duracoes.length,
    },
  };
}

/** 9 → “1 semana”, 40 → “6 semanas”, 75 → “2 meses e meio”… */
export function formatarDias(dias: number): string {
  if (dias < 7) return dias === 1 ? "1 dia" : `${dias} dias`;
  if (dias < 60) {
    const semanas = Math.round(dias / 7);
    return semanas === 1 ? "1 semana" : `${semanas} semanas`;
  }
  const meses = Math.round(dias / 30);
  return `${meses} meses`;
}
