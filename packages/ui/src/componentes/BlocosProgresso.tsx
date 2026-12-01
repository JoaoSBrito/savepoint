"use client";

import Box from "@mui/material/Box";
import { blocosAcesos } from "@savepoint/core";

export interface BlocosProgressoProps {
  /** De 0 a 1. */
  fracao: number;
  /** Cor dos blocos acesos (hex ou caminho da paleta). */
  cor?: string;
  total?: number;
  rotulo: string;
}

/** Barra de progresso em blocos de pixel. */
export function BlocosProgresso({ fracao, cor = "sp.status.jogando.base", total = 10, rotulo }: BlocosProgressoProps) {
  const acesos = blocosAcesos(fracao, total);
  return (
    <Box role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fracao * 100)} sx={{ display: "flex", gap: "3px" }}>
      {Array.from({ length: total }, (_, i) => (
        <Box key={i} sx={{ flex: 1, height: 10, bgcolor: i < acesos ? cor : "sp.superficie2" }} />
      ))}
    </Box>
  );
}
