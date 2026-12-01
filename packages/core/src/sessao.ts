import { z } from "zod";
import { NOTA_MAXIMA, NOTA_MINIMA, type Data } from "./tipos";

export const MINUTOS_MAXIMOS_DA_SESSAO = 24 * 60;
/** Atalhos do modal: +30 min, +1 h, +2 h, +3 h. */
export const ATALHOS_DA_SESSAO = [30, 60, 120, 180] as const;

/** Sessão a registrar (validada antes de chamar o banco). */
export function novaSessaoSchema(hoje: Data) {
  return z.object({
    jogoId: z.uuid(),
    minutos: z.number().int().min(1, "Informe quanto tempo você jogou").max(MINUTOS_MAXIMOS_DA_SESSAO, "Uma sessão vai até 24 horas"),
    jogadoEm: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha uma data")
      .refine((d) => d <= hoje, "A sessão não pode ser no futuro"),
    anotacao: z.string().max(2000),
    zerou: z.boolean(),
    nota: z.number().int().min(NOTA_MINIMA).max(NOTA_MAXIMA).nullable(),
  });
}
export type NovaSessao = z.infer<ReturnType<typeof novaSessaoSchema>>;

/** “Ontem” no mesmo formato de data. */
export function diaAnterior(data: Data): Data {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
