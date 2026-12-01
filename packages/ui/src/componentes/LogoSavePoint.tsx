"use client";

import Box from "@mui/material/Box";
import { useTheme } from "@mui/material/styles";
import { fontes } from "../tokens";

export interface LogoSavePointProps {
  /** Altura do símbolo em px. */
  tamanho?: number;
  /** Mostra o nome ao lado do símbolo. */
  comNome?: boolean;
  /** Fogueira apagada: usada nos estados vazios. */
  apagada?: boolean;
}

/** A toca em pixels com a fogueirinha acesa dentro (o save point). */
export function LogoSavePoint({ tamanho = 36, comNome = false, apagada = false }: LogoSavePointProps) {
  const { vars } = useTheme();
  const c = vars!.palette.sp;
  const chama = apagada ? c.borda : c.primaria;
  return (
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: 2.5 }}>
      <svg width={tamanho} height={tamanho} viewBox="0 0 16 16" shapeRendering="crispEdges" role="img" aria-label="Save Point">
        <rect x="5" y="2" width="6" height="1" fill={c.secundaria} />
        <rect x="3" y="3" width="10" height="1" fill={c.secundaria} />
        <rect x="2" y="4" width="12" height="1" fill={c.secundaria} />
        <rect x="1" y="5" width="14" height="10" fill={c.secundaria} />
        <rect x="6" y="7" width="4" height="1" fill={c.fundo} />
        <rect x="5" y="8" width="6" height="7" fill={c.fundo} />
        {apagada ? (
          <>
            <rect x="8" y="9" width="1" height="1" fill={chama} />
            <rect x="7" y="10" width="1" height="1" fill={chama} />
            <rect x="8" y="11" width="1" height="1" fill={chama} />
          </>
        ) : (
          <>
            <rect x="8" y="9" width="1" height="1" fill={chama} />
            <rect x="7" y="10" width="2" height="3" fill={chama} />
            <rect x="6" y="11" width="1" height="2" fill={chama} />
            <rect x="9" y="11" width="1" height="2" fill={chama} />
            <rect x="7" y="11" width="2" height="2" fill="#FFE08A" />
          </>
        )}
        <rect x="6" y="13" width="4" height="1" fill="#7A4A32" />
        <rect x="8" y="1" width="1" height="1" fill="#7FB08F" />
        <rect x="9" y="0" width="2" height="1" fill="#7FB08F" />
      </svg>
      {comNome && (
        <Box component="span" sx={{ fontFamily: fontes.pixel, fontWeight: 700, fontSize: Math.round(tamanho * 0.6), color: "text.primary", lineHeight: 1 }}>
          Save Point
        </Box>
      )}
    </Box>
  );
}
