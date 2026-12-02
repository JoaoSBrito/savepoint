import type { Data } from "./tipos";

const FUSO = "America/Sao_Paulo";

/** Hoje no fuso de São Paulo, no formato AAAA-MM-DD (o mesmo que o banco usa). */
export function hojeEmSaoPaulo(agora: Date = new Date()): Data {
  const partes = new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(agora);
  const v = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
  return `${v("year")}-${v("month")}-${v("day")}`;
}

/** “2026-03-12” → “12/03/2026”. */
export function formatarData(data: Data): string {
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}

/** “12/03” no ano de `hoje`; “04/11/2019” em outros anos. */
export function formatarDataCurta(data: Data, hoje: Data): string {
  return data.slice(0, 4) === hoje.slice(0, 4) ? formatarDiaMes(data) : formatarData(data);
}

/** “2026-03-12” → “12/03”. */
export function formatarDiaMes(data: Data): string {
  const [, mes, dia] = data.split("-");
  return `${dia}/${mes}`;
}
