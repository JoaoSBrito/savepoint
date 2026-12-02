"use client";

import type { SVGProps } from "react";

type Retangulo = readonly [x: number, y: number, largura: number, altura: number];

/** Ícones 8×8 do design system, desenhados pixel a pixel. */
const ICONES = {
  inicio: [[3, 0, 2, 1], [2, 1, 4, 1], [1, 2, 6, 1], [0, 3, 8, 1], [1, 4, 2, 4], [5, 4, 2, 4], [3, 4, 2, 2]],
  biblioteca: [[0, 0, 3, 3], [5, 0, 3, 3], [0, 5, 3, 3], [5, 5, 3, 3]],
  lista: [[0, 0, 2, 2], [3, 0, 5, 2], [0, 3, 2, 2], [3, 3, 5, 2], [0, 6, 2, 2], [3, 6, 5, 2]],
  kanban: [[0, 0, 2, 8], [3, 0, 2, 5], [6, 0, 2, 6]],
  estatisticas: [[0, 5, 2, 3], [3, 2, 2, 6], [6, 0, 2, 8]],
  ajustes: [[3, 0, 2, 1], [3, 7, 2, 1], [0, 3, 1, 2], [7, 3, 1, 2], [1, 1, 6, 2], [1, 5, 6, 2], [1, 3, 2, 2], [5, 3, 2, 2]],
  adicionar: [[3, 0, 2, 8], [0, 3, 8, 2]],
  buscar: [[1, 0, 4, 1], [0, 1, 1, 4], [5, 1, 1, 4], [1, 5, 4, 1], [5, 5, 1, 1], [6, 6, 2, 2]],
  filtros: [[0, 1, 8, 1], [1, 3, 6, 1], [3, 5, 2, 3]],
  jogar: [[2, 1, 1, 6], [3, 2, 1, 4], [4, 3, 1, 2]],
  pausa: [[1, 1, 2, 6], [5, 1, 2, 6]],
  coracao: [[1, 1, 2, 1], [5, 1, 2, 1], [0, 2, 8, 2], [1, 4, 6, 1], [2, 5, 4, 1], [3, 6, 2, 1]],
  check: [[0, 4, 1, 1], [1, 5, 1, 1], [2, 6, 1, 1], [3, 5, 1, 1], [4, 4, 1, 1], [5, 3, 1, 1], [6, 2, 1, 1], [7, 1, 1, 1]],
  fechar: [[0, 0, 2, 2], [6, 0, 2, 2], [2, 2, 1, 1], [5, 2, 1, 1], [3, 3, 2, 2], [2, 5, 1, 1], [5, 5, 1, 1], [0, 6, 2, 2], [6, 6, 2, 2]],
  mais: [[0, 3, 2, 2], [3, 3, 2, 2], [6, 3, 2, 2]],
  xicara: [[1, 2, 5, 4], [6, 3, 1, 2], [2, 6, 3, 1], [2, 0, 1, 1], [4, 1, 1, 1]],
  sair: [[0, 0, 4, 1], [0, 1, 1, 6], [0, 7, 4, 1], [3, 3, 4, 2], [5, 1, 1, 2], [5, 5, 1, 2], [6, 2, 1, 4]],
  calendario: [[1, 0, 1, 2], [6, 0, 1, 2], [0, 1, 8, 2], [0, 3, 1, 5], [7, 3, 1, 5], [0, 7, 8, 1], [2, 4, 1, 1], [4, 4, 1, 1], [5, 4, 1, 1], [2, 5, 1, 1], [4, 5, 1, 1]],
  voltar: [[2, 3, 6, 2], [3, 1, 1, 2], [3, 5, 1, 2], [1, 2, 1, 4]],
} as const satisfies Record<string, readonly Retangulo[]>;

export type NomeIconePixel = keyof typeof ICONES;

export interface IconePixelProps extends Omit<SVGProps<SVGSVGElement>, "children"> {
  nome: NomeIconePixel;
  /** Tamanho em px (múltiplos de 8 ficam mais nítidos). */
  tamanho?: number;
  cor?: string;
  /** Texto para leitores de tela; sem ele o ícone é decorativo. */
  rotulo?: string;
}

export function IconePixel({ nome, tamanho = 16, cor = "currentColor", rotulo, ...resto }: IconePixelProps) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      role={rotulo ? "img" : undefined}
      aria-label={rotulo}
      aria-hidden={rotulo ? undefined : true}
      focusable="false"
      {...resto}
    >
      {ICONES[nome].map(([x, y, w, h]) => (
        <rect key={`${x}-${y}-${w}-${h}`} x={x} y={y} width={w} height={h} fill={cor} />
      ))}
    </svg>
  );
}
