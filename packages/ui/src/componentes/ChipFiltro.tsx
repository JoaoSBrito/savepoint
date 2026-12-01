"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { cantos, degrau, fontes } from "../tokens";

export interface ChipFiltroProps {
  rotulo: string;
  marcado: boolean;
  onClick: () => void;
  /** Cor do ponto: hex ou caminho da paleta (ex.: "text.primary"). */
  cor?: string;
  contagem?: number;
}

/** Chip de filtro que liga e desliga (status da biblioteca). */
export function ChipFiltro({ rotulo, marcado, onClick, cor, contagem }: ChipFiltroProps) {
  return (
    <ButtonBase
      aria-pressed={marcado}
      onClick={onClick}
      sx={{
        gap: 2,
        minHeight: 38,
        px: 3,
        flexShrink: 0,
        clipPath: cantos(degrau.selo),
        bgcolor: marcado ? "sp.primaria" : "sp.superficie2",
        color: marcado ? "sp.sobrePrimaria" : "text.primary",
        fontFamily: fontes.pixel,
        fontWeight: 600,
        fontSize: 14,
        whiteSpace: "nowrap",
        "&.Mui-focusVisible": { outline: 3, outlineColor: "text.primary", outlineOffset: -3 },
      }}
    >
      {cor && <Box component="span" aria-hidden sx={{ width: 8, height: 8, bgcolor: cor }} />}
      {rotulo}
      {contagem !== undefined && " "}
      {contagem !== undefined && (
        <Box component="span" sx={{ fontFamily: fontes.texto, fontSize: 12, opacity: 0.8 }}>
          {contagem}
        </Box>
      )}
    </ButtonBase>
  );
}
