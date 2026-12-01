"use client";

import Box from "@mui/material/Box";
import { useState } from "react";
import { cantos, degrau, fontes } from "../tokens";

/** Tons quentes para capas sem imagem (o mesmo jogo sempre recebe o mesmo tom). */
const TONS = ["#C9D3E6", "#F3D7C4", "#E5DEF3", "#FCEDCB", "#DCEDE1", "#EAD9C6", "#E9D3D0", "#D6E4EF", "#E3EFC9", "#DDD6CC"];

export function tomDaCapa(titulo: string): string {
  let h = 0;
  for (const c of titulo) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TONS[h % TONS.length] as string;
}

export interface CapaJogoProps {
  titulo: string;
  url: string | null;
  /** Largura fixa em px; sem ela a capa ocupa a largura do contêiner (proporção 3:4). */
  largura?: number;
  canto?: number;
  /** Mostra o título na capa quando não há imagem. */
  mostrarTitulo?: boolean;
}

/** Capa 3:4 do jogo. Sem imagem (ou se ela falhar), um bloco de cor com o título. */
export function CapaJogo({ titulo, url, largura, canto = degrau.controle, mostrarTitulo = true }: CapaJogoProps) {
  const [falhou, setFalhou] = useState(false);
  const semImagem = !url || falhou;
  return (
    <Box
      sx={{
        position: "relative",
        width: largura ?? "100%",
        aspectRatio: "3 / 4",
        flexShrink: 0,
        clipPath: cantos(canto),
        bgcolor: tomDaCapa(titulo),
        overflow: "hidden",
      }}
    >
      {semImagem ? (
        mostrarTitulo && (
          <Box
            component="span"
            aria-hidden
            sx={{ position: "absolute", left: 0, right: 0, bottom: 0, p: 2, fontFamily: fontes.pixel, fontSize: 12, lineHeight: 1.2, color: "#3B2A22", overflowWrap: "anywhere" }}
          >
            {titulo}
          </Box>
        )
      ) : (
        <Box
          component="img"
          src={url}
          alt=""
          loading="lazy"
          onError={() => setFalhou(true)}
          sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      )}
    </Box>
  );
}
