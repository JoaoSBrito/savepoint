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

/** Primeiro ano aceito nas datas digitadas (evita “0002” enquanto se digita o ano). */
export const PRIMEIRO_ANO = 1970;

/** Põe as barras enquanto a pessoa digita: “0411” → “04/11”, “04112019” → “04/11/2019”. */
export function mascararData(texto: string): string {
  const d = texto.replace(/\D/g, "").slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

export type LeituraDeData = { ok: true; data: Data } | { ok: false; incompleta: boolean; erro: string };

/** Lê uma data digitada em dd/mm/aaaa: só vale completa, real, a partir de 1970 e até hoje. */
export function lerDataDigitada(texto: string, hoje: Data): LeituraDeData {
  const d = texto.replace(/\D/g, "");
  if (d.length < 8) return { ok: false, incompleta: true, erro: "Complete a data no formato dd/mm/aaaa." };
  const dia = Number(d.slice(0, 2));
  const mes = Number(d.slice(2, 4));
  const ano = Number(d.slice(4, 8));
  const real = new Date(Date.UTC(ano, mes - 1, dia));
  if (mes < 1 || mes > 12 || dia < 1 || real.getUTCDate() !== dia || real.getUTCMonth() !== mes - 1) {
    return { ok: false, incompleta: false, erro: "Essa data não existe." };
  }
  if (ano < PRIMEIRO_ANO) return { ok: false, incompleta: false, erro: `Use um ano a partir de ${PRIMEIRO_ANO}.` };
  const data = `${d.slice(4, 8)}-${d.slice(2, 4)}-${d.slice(0, 2)}`;
  if (data > hoje) return { ok: false, incompleta: false, erro: "A data não pode estar no futuro." };
  return { ok: true, data };
}
