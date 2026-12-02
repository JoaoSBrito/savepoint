import { z } from "zod";
import { PRIORIDADES, STATUS } from "./tipos";

// ───────────── Resposta do IGDB (só o que usamos) ─────────────

export const jogoIgdbSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  first_release_date: z.number().optional(),
  cover: z.object({ image_id: z.string() }).optional(),
  genres: z.array(z.object({ name: z.string() })).optional(),
  platforms: z.array(z.object({ id: z.number(), name: z.string() })).optional(),
  involved_companies: z.array(z.object({ developer: z.boolean().optional(), company: z.object({ name: z.string() }).optional() })).optional(),
});
export type JogoIgdb = z.infer<typeof jogoIgdbSchema>;

/** Campos pedidos ao IGDB na busca e ao adicionar. */
export const CAMPOS_IGDB =
  "name,first_release_date,cover.image_id,genres.name,platforms.id,platforms.name,involved_companies.developer,involved_companies.company.name";

// ───────────── Tradução ─────────────

const GENEROS: Record<string, string> = {
  "Role-playing (RPG)": "RPG",
  Adventure: "Aventura",
  Platform: "Plataforma",
  Shooter: "Tiro",
  Puzzle: "Quebra-cabeça",
  Strategy: "Estratégia",
  "Real Time Strategy (RTS)": "Estratégia em tempo real",
  "Turn-based strategy (TBS)": "Estratégia por turnos",
  Tactical: "Tático",
  Simulator: "Simulação",
  Indie: "Indie",
  Racing: "Corrida",
  Sport: "Esporte",
  Fighting: "Luta",
  "Hack and slash/Beat 'em up": "Hack and slash",
  Arcade: "Arcade",
  Music: "Música",
  "Point-and-click": "Point-and-click",
  "Visual Novel": "Visual novel",
  "Card & Board Game": "Cartas e tabuleiro",
  MOBA: "MOBA",
  "Quiz/Trivia": "Quiz",
  Pinball: "Pinball",
};

/** Gênero do IGDB em português (os sem tradução ficam como vieram). */
export const traduzirGenero = (nome: string) => GENEROS[nome] ?? nome;

/** Plataformas do IGDB (pelo nome) → plataformas do Save Point. O resto antigo vira “retro”. */
const PLATAFORMAS: Record<string, string> = {
  "PC (Microsoft Windows)": "pc",
  Mac: "pc",
  Linux: "pc",
  "Web browser": "pc",
  "PlayStation 5": "playstation-5",
  "PlayStation 4": "playstation-4",
  "Xbox Series X|S": "xbox-series",
  "Xbox One": "xbox-one",
  "Nintendo Switch": "switch",
  "Nintendo Switch 2": "switch-2",
  Android: "celular",
  iOS: "celular",
};
const IGNORADAS = new Set(["Google Stadia", "Meta Quest 2", "Meta Quest 3", "Oculus Quest", "PlayStation VR2", "SteamVR", "Oculus Rift", "Oculus VR", "Windows Mixed Reality"]);

export function plataformasDoIgdb(nomes: readonly string[]): string[] {
  const ids = new Set<string>();
  for (const n of nomes) {
    if (IGNORADAS.has(n)) continue;
    ids.add(PLATAFORMAS[n] ?? "retro");
  }
  // Jogo de PC roda no Steam Deck (o IGDB não lista o Deck à parte).
  if (ids.has("pc")) ids.add("steam-deck");
  return [...ids];
}

export const urlDaCapa = (imageId: string) => `https://images.igdb.com/igdb/image/upload/t_cover_big_2x/${imageId}.jpg`;

// ───────────── O que o app usa ─────────────

/** Jogo do catálogo como a busca devolve e a função adicionar_jogo recebe. */
export const itemCatalogoSchema = z.object({
  id_externo: z.number().int(),
  titulo: z.string(),
  ano: z.number().int().nullable(),
  estudio: z.string().nullable(),
  generos: z.array(z.string()),
  plataformas: z.array(z.string()),
  capa_url: z.string().nullable(),
  duracao_media_min: z.number().int().nullable(),
});
export type ItemCatalogo = z.infer<typeof itemCatalogoSchema>;

export function montarItemCatalogo(j: JogoIgdb, duracaoMediaSegundos: number | null = null): ItemCatalogo {
  const ano = j.first_release_date ? new Date(j.first_release_date * 1000).getUTCFullYear() : null;
  const estudio = j.involved_companies?.find((c) => c.developer && c.company)?.company?.name ?? j.involved_companies?.find((c) => c.company)?.company?.name ?? null;
  return {
    id_externo: j.id,
    titulo: j.name.trim(),
    ano: ano && ano >= 1950 && ano <= 2100 ? ano : null,
    estudio,
    generos: [...new Set((j.genres ?? []).map((g) => traduzirGenero(g.name)))],
    plataformas: plataformasDoIgdb((j.platforms ?? []).map((p) => p.name)),
    capa_url: j.cover ? urlDaCapa(j.cover.image_id) : null,
    duracao_media_min: duracaoMediaSegundos && duracaoMediaSegundos > 0 ? Math.round(duracaoMediaSegundos / 60) : null,
  };
}

/** Resultado da busca: o jogo e as plataformas em que ele já está na toca. */
export const resultadoBuscaSchema = itemCatalogoSchema.extend({ ja_na_toca: z.array(z.string()) });
export type ResultadoBusca = z.infer<typeof resultadoBuscaSchema>;

/** Texto da busca: precisa de ao menos 2 letras. */
export const termoDeBuscaSchema = z.string().trim().min(2).max(80);

const dataSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/**
 * Pedido para adicionar um jogo (o servidor busca os dados de novo no IGDB).
 * Datas nulas querem dizer “não lembro”; só a conclusão de um jogo zerado é obrigatória.
 */
export const pedidoAdicionarSchema = z
  .object({
    idExterno: z.number().int().positive(),
    plataformaId: z.string().min(1),
    status: z.enum(STATUS),
    prioridade: z.enum(PRIORIDADES).nullable(),
    iniciadoEm: dataSchema.nullable(),
    concluidoEm: dataSchema.nullable(),
    nota: z.number().int().min(1).max(5).nullable(),
    minutos: z.number().int().min(0).max(100_000),
  })
  .superRefine((p, ctx) => {
    if (p.status === "concluido" && !p.concluidoEm) ctx.addIssue({ code: "custom", path: ["concluidoEm"], message: "Informe quando você zerou o jogo" });
    if (p.status === "concluido" && p.iniciadoEm && p.concluidoEm && p.concluidoEm < p.iniciadoEm) {
      ctx.addIssue({ code: "custom", path: ["concluidoEm"], message: "A data em que você zerou está antes da data em que começou" });
    }
  });
export type PedidoAdicionar = z.infer<typeof pedidoAdicionarSchema>;

/** Escapa aspas para a linguagem de consulta do IGDB. */
export const escaparBusca = (termo: string) => termo.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
