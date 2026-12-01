import type { NomeIconePixel } from "@savepoint/ui";

export interface ItemNavegacao {
  href: string;
  rotulo: string;
  /** Rótulo curto da barra inferior do celular. */
  rotuloCurto: string;
  icone: NomeIconePixel;
}

export const ITENS_NAVEGACAO: ItemNavegacao[] = [
  { href: "/", rotulo: "Início", rotuloCurto: "Início", icone: "inicio" },
  { href: "/biblioteca", rotulo: "Biblioteca", rotuloCurto: "Biblioteca", icone: "biblioteca" },
  { href: "/estatisticas", rotulo: "Estatísticas", rotuloCurto: "Números", icone: "estatisticas" },
  { href: "/ajustes", rotulo: "Configurações", rotuloCurto: "Ajustes", icone: "ajustes" },
];

export const HREF_ADICIONAR = "/adicionar";

/** “/” só é ativo no Início; os demais valem para as subpáginas (ex.: /jogos/… fica em Biblioteca). */
export function itemAtivo(caminho: string, href: string): boolean {
  if (href === "/") return caminho === "/";
  if (href === "/biblioteca" && caminho.startsWith("/jogos")) return true;
  return caminho === href || caminho.startsWith(`${href}/`);
}
