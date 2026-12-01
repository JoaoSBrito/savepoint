import type { Status } from "@savepoint/core";

/** Fontes carregadas pelo app (next/font) com reservas. */
export const fontes = {
  pixel: "var(--fonte-pixel, 'Pixelify Sans'), ui-monospace, monospace",
  texto: "var(--fonte-texto, 'Nunito'), system-ui, sans-serif",
} as const;

export interface CoresDoStatus {
  /** Cor do status em gráficos e no Kanban. */
  base: string;
  /** Fundo do selo. */
  fundo: string;
  /** Ponto e ícone dentro do selo. */
  tinta: string;
}

export interface CoresSavePoint {
  fundo: string;
  superficie: string;
  /** Trilhos, capas sem imagem, botões neutros. */
  superficie2: string;
  borda: string;
  /** Sombra dura de cards e painéis. */
  sombra: string;
  texto: string;
  textoSuave: string;
  /** Brasa: botão principal. */
  primaria: string;
  sobrePrimaria: string;
  sombraPrimaria: string;
  /** Terracota: logo, links e corações. */
  secundaria: string;
  /** Fundo do item ativo da navegação e de destaques suaves. */
  destaque: string;
  sucesso: string;
  alerta: string;
  erro: string;
  sobreErro: string;
  sombraErro: string;
  coracao: string;
  coracaoVazio: string;
  /** Fundo atrás de modais. */
  veu: string;
  status: Record<Status, CoresDoStatus>;
}

/** “Tarde na toca”. */
export const claro: CoresSavePoint = {
  fundo: "#FBF3E6",
  superficie: "#FFFDF8",
  superficie2: "#F3E3CC",
  borda: "#E8D9C2",
  sombra: "#E8D9C2",
  texto: "#3B2A22",
  textoSuave: "#7A6656",
  primaria: "#F2A93B",
  sobrePrimaria: "#3B2A22",
  sombraPrimaria: "#B0741A",
  secundaria: "#C4532F",
  destaque: "#FCEDCB",
  sucesso: "#4E8A57",
  alerta: "#B0741A",
  erro: "#B8432F",
  sobreErro: "#FFFFFF",
  sombraErro: "#7E2B1E",
  coracao: "#C4532F",
  coracaoVazio: "#E8D9C2",
  veu: "rgba(59, 42, 34, 0.45)",
  status: {
    quero_jogar: { base: "#9B87CF", fundo: "#E5DEF3", tinta: "#6F5BAE" },
    jogando: { base: "#E9805C", fundo: "#F9DCCF", tinta: "#C4532F" },
    concluido: { base: "#7FB08F", fundo: "#DCEDE1", tinta: "#4E8A57" },
    pausado: { base: "#F2C46D", fundo: "#FCEDCB", tinta: "#B0741A" },
    abandonado: { base: "#A89B8E", fundo: "#ECE6DF", tinta: "#7A6656" },
  },
};

/** “Noite na fogueira”. */
export const escuro: CoresSavePoint = {
  fundo: "#1E1726",
  superficie: "#2A2133",
  superficie2: "#43364F",
  borda: "#43364F",
  sombra: "#120D18",
  texto: "#F6EBDD",
  textoSuave: "#B9A9B8",
  primaria: "#F5B54A",
  sobrePrimaria: "#1E1726",
  sombraPrimaria: "#120D18",
  secundaria: "#E9805C",
  destaque: "#43364F",
  sucesso: "#9CD7A6",
  alerta: "#F5C46B",
  erro: "#F28C7E",
  sobreErro: "#1E1726",
  sombraErro: "#120D18",
  coracao: "#E9805C",
  coracaoVazio: "#43364F",
  veu: "rgba(18, 13, 24, 0.6)",
  status: {
    quero_jogar: { base: "#9B87CF", fundo: "#3A3150", tinta: "#B7A6E6" },
    jogando: { base: "#E9805C", fundo: "#4A2E2E", tinta: "#E9805C" },
    concluido: { base: "#7FB08F", fundo: "#2E3E36", tinta: "#9CD7A6" },
    pausado: { base: "#F2C46D", fundo: "#4A3B26", tinta: "#F2C46D" },
    abandonado: { base: "#A89B8E", fundo: "#3A3238", tinta: "#B9A9B8" },
  },
};

/** Cantos “em degrau” de pixel (clip-path). Tamanhos do design system: 3, 4, 6 e 8 px. */
export function cantos(px: number): string {
  const p = `${px}px`;
  const f = `calc(100% - ${p})`;
  return `polygon(0 ${p}, ${p} ${p}, ${p} 0, ${f} 0, ${f} ${p}, 100% ${p}, 100% ${f}, ${f} ${f}, ${f} 100%, ${p} 100%, ${p} ${f}, 0 ${f})`;
}

export const degrau = { selo: 3, controle: 4, card: 6, modal: 8 } as const;

/** Sombra dura sem desfoque (aplicada com filter: drop-shadow num invólucro, para não ser cortada pelo clip-path). */
export const sombraDura = (px: number, cor: string) => `drop-shadow(${px}px ${px}px 0 ${cor})`;

export const layout = {
  larguraMenuLateral: 232,
  alturaBarraInferior: 72,
  /** A partir daqui o app usa o menu lateral. */
  quebraDesktop: 900,
} as const;
