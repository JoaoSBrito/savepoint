/** O tempo é guardado em minutos; a tela mostra horas. */

/** 90 → “1 h 30”, 120 → “2 h”, 45 → “45 min”, 0 → “0 h”. */
export function formatarMinutos(minutos: number): string {
  const total = Math.max(0, Math.round(minutos));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h && m) return `${h} h ${String(m).padStart(2, "0")}`;
  if (h) return `${h} h`;
  if (m) return `${m} min`;
  return "0 h";
}

/** Só as horas cheias, para números grandes: 1950 → “32 h”. */
export function formatarHoras(minutos: number): string {
  return `${Math.floor(Math.max(0, minutos) / 60)} h`;
}

export const horasParaMinutos = (horas: number) => Math.round(horas * 60);

/** Passo do ajuste fino no modal de sessão. */
export const PASSO_DA_SESSAO = 15;

/** Soma ou subtrai minutos sem passar de um mínimo. */
export function ajustarMinutos(minutos: number, delta: number, minimo = 0): number {
  return Math.max(minimo, minutos + delta);
}
