"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

export interface EstadoVazioProps {
  titulo: string;
  descricao?: string;
  ilustracao?: ReactNode;
  acao?: ReactNode;
}

/** Estado vazio: ilustração, título em pixel, uma frase gentil e uma saída clara. */
export function EstadoVazio({ titulo, descricao, ilustracao, acao }: EstadoVazioProps) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 3, py: 10, px: 4 }}>
      {ilustracao}
      <Typography variant="h2" component="p" sx={{ fontSize: 22 }}>
        {titulo}
      </Typography>
      {descricao && <Typography sx={{ color: "text.secondary", maxWidth: 440, lineHeight: 1.5 }}>{descricao}</Typography>}
      {acao && <Box sx={{ mt: 2 }}>{acao}</Box>}
    </Box>
  );
}
