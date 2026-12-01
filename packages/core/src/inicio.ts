import type { Data, Prioridade, Status } from "./tipos";

/** “Bom dia”, “Boa tarde” ou “Boa noite”, pela hora local (0–23). */
export function saudacao(hora: number): string {
  if (hora >= 5 && hora < 12) return "Bom dia";
  if (hora >= 12 && hora < 18) return "Boa tarde";
  return "Boa noite";
}

/** Hora atual em São Paulo (0–23). */
export function horaEmSaoPaulo(agora: Date = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", hour: "numeric", hourCycle: "h23" }).format(agora)) % 24;
}

const MS_DIA = 86_400_000;
const diasEntre = (de: Data, ate: Data) => Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / MS_DIA);

/** “hoje”, “ontem”, “há 3 dias”, “há 2 semanas”, “em 12/03”. */
export function haQuantoTempo(data: Data, hoje: Data): string {
  const d = diasEntre(data, hoje);
  if (d <= 0) return "hoje";
  if (d === 1) return "ontem";
  if (d < 7) return `há ${d} dias`;
  if (d < 28) return `há ${Math.floor(d / 7)} ${d < 14 ? "semana" : "semanas"}`;
  const [, mes, dia] = data.split("-");
  return `em ${dia}/${mes}`;
}

/** Progresso em relação à duração média: de 0 a 1 (nunca passa de 1). Sem duração, null. */
export function progresso(minutosJogados: number, duracaoMediaMin: number | null): number | null {
  if (!duracaoMediaMin || duracaoMediaMin <= 0) return null;
  return Math.min(1, Math.max(0, minutosJogados / duracaoMediaMin));
}

/** Quantos dos `total` blocos da barra pixelada ficam acesos. */
export const blocosAcesos = (fracao: number, total = 10) => Math.round(fracao * total);

export interface JogoParaInicio {
  id: string;
  titulo: string;
  status: Status;
  prioridade: Prioridade | null;
  posicaoFila: number | null;
  plataformaId: string;
  minutosJogados: number;
  concluidoEm: Data | null;
  atualizadoEm: string;
  ultimaSessaoEm: Data | null;
}

export interface SessaoDoAno {
  jogadoEm: Data;
  minutos: number;
}

export interface ResumoDoInicio<T extends JogoParaInicio> {
  jogando: T[];
  /** Fila em ordem, os primeiros `limiteFila`. */
  proximos: T[];
  naFila: number;
  naFilaAlta: number;
  total: number;
  plataformas: number;
  zeradosNoAno: number;
  ultimoZerado: T | null;
  minutosNoAno: number;
  sessoesNoAno: number;
}

export function resumirInicio<T extends JogoParaInicio>(jogos: readonly T[], sessoesDoAno: readonly SessaoDoAno[], ano: number, limiteFila = 5): ResumoDoInicio<T> {
  const fila = jogos.filter((j) => j.status === "quero_jogar").sort((a, b) => (a.posicaoFila ?? Infinity) - (b.posicaoFila ?? Infinity));
  const jogando = jogos
    .filter((j) => j.status === "jogando")
    .sort((a, b) => (b.ultimaSessaoEm ?? b.atualizadoEm.slice(0, 10)).localeCompare(a.ultimaSessaoEm ?? a.atualizadoEm.slice(0, 10)));
  const zerados = jogos.filter((j) => j.status === "concluido" && j.concluidoEm?.startsWith(`${ano}-`)).sort((a, b) => (b.concluidoEm ?? "").localeCompare(a.concluidoEm ?? ""));
  const doAno = sessoesDoAno.filter((s) => s.jogadoEm.startsWith(`${ano}-`));
  return {
    jogando,
    proximos: fila.slice(0, limiteFila),
    naFila: fila.length,
    naFilaAlta: fila.filter((j) => j.prioridade === "alta").length,
    total: jogos.length,
    plataformas: new Set(jogos.map((j) => j.plataformaId)).size,
    zeradosNoAno: zerados.length,
    ultimoZerado: zerados[0] ?? null,
    minutosNoAno: doAno.reduce((t, s) => t + s.minutos, 0),
    sessoesNoAno: doAno.length,
  };
}

/** Dias sem mexer num jogo pausado para o Início lembrar dele (com carinho). */
export const DIAS_PARA_LEMBRAR_PAUSADO = 30;

/** O pausado esquecido há mais tempo (ou null). */
export function pausadoEsquecido<T extends JogoParaInicio>(jogos: readonly T[], hoje: Data): T | null {
  const candidatos = jogos
    .filter((j) => j.status === "pausado")
    .map((j) => ({ j, ultimo: j.ultimaSessaoEm && j.ultimaSessaoEm > j.atualizadoEm.slice(0, 10) ? j.ultimaSessaoEm : j.atualizadoEm.slice(0, 10) }))
    .filter(({ ultimo }) => diasEntre(ultimo, hoje) >= DIAS_PARA_LEMBRAR_PAUSADO)
    .sort((a, b) => a.ultimo.localeCompare(b.ultimo));
  return candidatos[0]?.j ?? null;
}

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** “desde agosto” (mesmo ano) ou “desde agosto de 2025”. */
export function desdeQuando(momento: string, hoje: Data): string {
  const [ano, mes] = momento.slice(0, 7).split("-");
  const nome = MESES[Number(mes) - 1] ?? "";
  return ano === hoje.slice(0, 4) ? `desde ${nome}` : `desde ${nome} de ${ano}`;
}
