import { z } from "zod";
import { NOTA_MAXIMA, NOTA_MINIMA, PRIORIDADES, STATUS, TEMAS } from "../tipos";

const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida");

export const statusSchema = z.enum(STATUS);
export const prioridadeSchema = z.enum(PRIORIDADES);
export const temaSchema = z.enum(TEMAS);
export const notaSchema = z.number().int().min(NOTA_MINIMA).max(NOTA_MAXIMA);

/** Linha da view `v_jogos` (jogo do usuário + dados do catálogo). */
export const jogoSchema = z.object({
  id: z.uuid(),
  catalogo_id: z.uuid(),
  id_externo: z.number().int(),
  titulo: z.string(),
  ano: z.number().int().nullable(),
  estudio: z.string().nullable(),
  generos: z.array(z.string()),
  capa_url: z.string().nullable(),
  duracao_media_min: z.number().int().nullable(),
  plataforma_id: z.string(),
  plataforma_nome: z.string(),
  status: statusSchema,
  prioridade: prioridadeSchema.nullable(),
  posicao_fila: z.number().int().nullable(),
  nota: notaSchema.nullable(),
  minutos_jogados: z.number().int().min(0),
  iniciado_em: data.nullable(),
  concluido_em: data.nullable(),
  anotacoes: z.string(),
  criado_em: z.string(),
  atualizado_em: z.string(),
  ultima_sessao_em: data.nullable(),
  revisar_conclusao: z.boolean(),
});
export type JogoLinha = z.infer<typeof jogoSchema>;

export const sessaoSchema = z.object({
  id: z.uuid(),
  jogo_id: z.uuid(),
  jogado_em: data,
  minutos: z.number().int().positive(),
  anotacao: z.string(),
  criado_em: z.string(),
});
export type SessaoLinha = z.infer<typeof sessaoSchema>;

export const perfilSchema = z.object({
  id: z.uuid(),
  tema: temaSchema,
  meta_anual: z.number().int().positive().nullable(),
  ultimo_backup_em: z.string().nullable(),
});
export type PerfilLinha = z.infer<typeof perfilSchema>;

/** Login: e-mail e senha. */
export const entrarSchema = z.object({
  email: z.email("Confira o e-mail"),
  senha: z.string().min(1, "Digite a senha"),
});
export type DadosEntrar = z.infer<typeof entrarSchema>;

export const historicoSchema = z.object({
  de: statusSchema.nullable(),
  para: statusSchema,
  em: z.string(),
});
export type HistoricoLinha = z.infer<typeof historicoSchema>;

export const plataformaSchema = z.object({ id: z.string(), nome: z.string() });
export type Plataforma = z.infer<typeof plataformaSchema>;
