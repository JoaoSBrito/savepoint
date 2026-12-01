"use client";

import Box from "@mui/material/Box";
import { NOME_DO_STATUS, type Status } from "@savepoint/core";
import { cantos, degrau, fontes } from "../tokens";

export interface SeloStatusProps {
  status: Status;
  tamanho?: "pequeno" | "medio";
}

/** Selo do status: fundo suave, ponto na cor do status e o nome em pixel. */
export function SeloStatus({ status, tamanho = "medio" }: SeloStatusProps) {
  const pequeno = tamanho === "pequeno";
  return (
    <Box
      component="span"
      sx={(t) => ({
        display: "inline-flex",
        alignItems: "center",
        gap: pequeno ? 1.5 : 2,
        px: pequeno ? 2 : 3,
        py: pequeno ? 0.75 : 1.5,
        clipPath: cantos(degrau.selo),
        bgcolor: t.vars!.palette.sp.status[status].fundo,
        color: "text.primary",
        fontFamily: fontes.pixel,
        fontWeight: 600,
        fontSize: pequeno ? 12 : 14,
        lineHeight: 1.2,
        whiteSpace: "nowrap",
      })}
    >
      <Box component="span" aria-hidden sx={(t) => ({ width: pequeno ? 7 : 8, height: pequeno ? 7 : 8, bgcolor: t.vars!.palette.sp.status[status].tinta, flexShrink: 0 })} />
      {NOME_DO_STATUS[status]}
    </Box>
  );
}
