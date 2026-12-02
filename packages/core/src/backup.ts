import { z } from "zod";
import { itemCatalogoSchema } from "./catalogo";
import { NOME_DA_PRIORIDADE, NOME_DO_STATUS, PRIORIDADES, STATUS, TEMAS, type Data } from "./tipos";

const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const backupSchema = z.object({
  formato: z.literal("savepoint-backup"),
  versao: z.literal(1),
  exportado_em: z.string(),
  perfil: z.object({ tema: z.enum(TEMAS), meta_anual: z.number().int().positive().nullable() }),
  plataformas: z.array(z.string()),
  jogos: z
    .array(
      z.object({
        catalogo: itemCatalogoSchema,
        plataforma_id: z.string(),
        status: z.enum(STATUS),
        prioridade: z.enum(PRIORIDADES).nullable(),
        posicao_fila: z.number().int().positive().nullable(),
        nota: z.number().int().min(1).max(5).nullable(),
        minutos_jogados: z.number().int().min(0),
        iniciado_em: data.nullable(),
        concluido_em: data.nullable(),
        anotacoes: z.string(),
        criado_em: z.string(),
        sessoes: z.array(z.object({ jogado_em: data, minutos: z.number().int().min(1).max(1440), anotacao: z.string() })),
        historico: z.array(z.object({ de: z.enum(STATUS).nullable(), para: z.enum(STATUS), em: z.string() })),
      }),
    )
    .max(5000),
});
export type Backup = z.infer<typeof backupSchema>;
export type JogoDoBackup = Backup["jogos"][number];

/** Lê o texto de um arquivo e diz, em português, o que está errado se não for um backup. */
export function lerBackup(texto: string): { ok: true; backup: Backup } | { ok: false; erro: string } {
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    return { ok: false, erro: "Esse arquivo não é um JSON válido. Escolha o arquivo .json exportado pelo Save Point." };
  }
  if (!bruto || typeof bruto !== "object" || (bruto as { formato?: unknown }).formato !== "savepoint-backup") {
    return { ok: false, erro: "Esse arquivo não parece um backup do Save Point." };
  }
  if ((bruto as { versao?: unknown }).versao !== 1) return { ok: false, erro: "Esse backup é de uma versão do Save Point que este app não conhece." };
  const r = backupSchema.safeParse(bruto);
  if (!r.success) {
    const caminho = r.error.issues[0]?.path ?? [];
    const indice = caminho[0] === "jogos" && typeof caminho[1] === "number" ? caminho[1] : null;
    return { ok: false, erro: indice !== null ? `O jogo nº ${indice + 1} do backup tem dados inválidos. Nada foi importado.` : "O backup tem dados inválidos. Nada foi importado." };
  }
  return { ok: true, backup: r.data };
}

/** Resumo para a pessoa decidir antes de importar. `existentes`: chaves “idExterno:plataforma” que já estão na toca. */
export function resumirBackup(b: Backup, existentes: ReadonlySet<string>) {
  const repetidos = b.jogos.filter((j) => existentes.has(chaveDoJogo(j.catalogo.id_externo, j.plataforma_id))).length;
  return {
    jogos: b.jogos.length,
    sessoes: b.jogos.reduce((t, j) => t + j.sessoes.length, 0),
    novos: b.jogos.length - repetidos,
    repetidos,
    exportadoEm: b.exportado_em,
  };
}

export const chaveDoJogo = (idExterno: number, plataformaId: string) => `${idExterno}:${plataformaId}`;

/** Nome do arquivo: savepoint-backup-2026-12-01.json */
export const nomeDoArquivo = (hoje: Data, extensao: "json" | "csv") => `savepoint-${extensao === "json" ? "backup" : "biblioteca"}-${hoje}.${extensao}`;

// ───────────── CSV (para abrir em planilhas) ─────────────

export interface LinhaCsv {
  titulo: string;
  plataforma: string;
  status: Backup["jogos"][number]["status"];
  prioridade: Backup["jogos"][number]["prioridade"];
  nota: number | null;
  minutosJogados: number;
  iniciadoEm: Data | null;
  concluidoEm: Data | null;
  generos: readonly string[];
  anotacoes: string;
}

const celula = (v: string) => (/[";\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** CSV com “;” e marca de UTF-8, como o Excel em português espera. */
export function paraCsv(linhas: readonly LinhaCsv[]): string {
  const cabecalho = ["Jogo", "Plataforma", "Status", "Prioridade", "Nota", "Horas", "Comecei em", "Zerei em", "Gêneros", "Anotações"];
  const corpo = linhas.map((l) =>
    [
      l.titulo,
      l.plataforma,
      NOME_DO_STATUS[l.status],
      l.prioridade ? NOME_DA_PRIORIDADE[l.prioridade] : "",
      l.nota ? String(l.nota) : "",
      (l.minutosJogados / 60).toFixed(1).replace(".", ","),
      l.iniciadoEm ?? "",
      l.concluidoEm ?? "",
      l.generos.join(", "),
      l.anotacoes,
    ]
      .map(celula)
      .join(";"),
  );
  return `\uFEFF${[cabecalho.join(";"), ...corpo].join("\r\n")}\r\n`;
}
