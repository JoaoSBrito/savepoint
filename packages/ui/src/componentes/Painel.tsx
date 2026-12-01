"use client";

import Box, { type BoxProps } from "@mui/material/Box";
import { cantos, degrau, sombraDura } from "../tokens";

export interface PainelProps extends BoxProps {
  /** Tamanho do degrau dos cantos (6 para cards, 8 para modais). */
  canto?: number;
  /** Sem sombra (ex.: painéis dentro de outros painéis). */
  semSombra?: boolean;
}

/** Superfície com cantos em degrau e sombra dura (cards, painéis e modais). */
export function Painel({ canto = degrau.card, semSombra = false, sx, children, ...resto }: PainelProps) {
  return (
    <Box sx={(t) => ({ filter: semSombra ? "none" : sombraDura(4, t.vars!.palette.sp.sombra), minWidth: 0, height: "100%" })}>
      <Box sx={[{ bgcolor: "sp.superficie", clipPath: cantos(canto), p: 5 }, ...(Array.isArray(sx) ? sx : [sx])]} {...resto}>
        {children}
      </Box>
    </Box>
  );
}
