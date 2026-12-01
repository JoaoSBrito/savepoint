"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { EstadoVazio, LogoSavePoint } from "@savepoint/ui";
import type { ReactNode } from "react";

/** Tela provisória: some à medida que as etapas chegam. */
export function TelaEmBreve({ titulo, etapa, children }: { titulo: string; etapa: number; children?: ReactNode }) {
  return (
    <Box sx={{ maxWidth: 1100, mx: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
      <Typography variant="h1">{titulo}</Typography>
      <EstadoVazio
        ilustracao={<LogoSavePoint tamanho={96} apagada />}
        titulo="Esta parte da toca ainda está sendo construída"
        descricao={`Chega na etapa ${etapa}. A fogueira já está separada.`}
        acao={children}
      />
    </Box>
  );
}
