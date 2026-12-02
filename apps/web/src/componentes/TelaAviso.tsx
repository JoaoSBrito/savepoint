"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { BotaoPixel, LogoSavePoint, Painel } from "@savepoint/ui";
import Link from "next/link";

/** Página inteira para “não encontrado” e erros inesperados. */
export function TelaAviso({ titulo, descricao, onTentarDeNovo }: { titulo: string; descricao: string; onTentarDeNovo?: () => void }) {
  return (
    <Box component="main" sx={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", px: 4, py: 10, bgcolor: "background.default", color: "text.primary" }}>
      <Box sx={{ width: "100%", maxWidth: 480 }}>
        <Painel canto={8} sx={{ p: 8, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, textAlign: "center" }}>
          <LogoSavePoint tamanho={96} apagada />
          <Typography variant="h1" sx={{ fontSize: 26 }}>
            {titulo}
          </Typography>
          <Typography sx={{ color: "text.secondary", lineHeight: 1.5 }}>{descricao}</Typography>
          <Box sx={{ display: "flex", gap: 3, flexWrap: "wrap", justifyContent: "center", mt: 2 }}>
            {onTentarDeNovo && <BotaoPixel onClick={onTentarDeNovo}>Tentar de novo</BotaoPixel>}
            <BotaoPixel href="/" LinkComponent={Link} variante={onTentarDeNovo ? "secundario" : "primario"}>
              Voltar ao Início
            </BotaoPixel>
          </Box>
        </Painel>
      </Box>
    </Box>
  );
}
