/** Status de um jogo na toca, na ordem em que aparecem nas telas. */
export const STATUS = ["quero_jogar", "jogando", "concluido", "pausado", "abandonado"] as const;
export type Status = (typeof STATUS)[number];

export const NOME_DO_STATUS: Record<Status, string> = {
  quero_jogar: "Quero jogar",
  jogando: "Jogando",
  concluido: "Concluído",
  pausado: "Pausado",
  abandonado: "Abandonado",
};

/** Prioridade na fila (“Quero jogar”). */
export const PRIORIDADES = ["baixa", "media", "alta"] as const;
export type Prioridade = (typeof PRIORIDADES)[number];

export const NOME_DA_PRIORIDADE: Record<Prioridade, string> = {
  baixa: "Baixa",
  media: "Média",
  alta: "Alta",
};

export const TEMAS = ["claro", "escuro", "auto"] as const;
export type Tema = (typeof TEMAS)[number];

/** Nota pessoal: 1 a 5 corações. */
export const NOTA_MINIMA = 1;
export const NOTA_MAXIMA = 5;

/** Data no formato do banco (AAAA-MM-DD). */
export type Data = string;
