"use client";

import Box from "@mui/material/Box";
import { CapaJogo, fontes, Painel, SeletorStatus } from "@savepoint/ui";
import Link from "next/link";
import type { Status } from "@savepoint/core";
import type { Jogo } from "@/services/jogos";
import { metaDoJogo } from "./textos";

export function CardJogo({ jogo, onMudarStatus }: { jogo: Jogo; onMudarStatus: (s: Status) => void }) {
  return (
    <Painel component="article" sx={{ p: 2.5, display: "flex", flexDirection: "column", gap: 2.5, height: "100%", boxSizing: "border-box" }}>
      <Box component={Link} href={`/jogos/${jogo.id}`} sx={{ display: "flex", flexDirection: "column", gap: 2, color: "text.primary", textDecoration: "none", "&:focus-visible": { outline: 3, outlineColor: "text.primary" } }}>
        <CapaJogo titulo={jogo.titulo} url={jogo.capaUrl} />
        <Box component="span" sx={{ fontFamily: fontes.pixel, fontWeight: 600, fontSize: 17, lineHeight: 1.2 }}>
          {jogo.titulo}
        </Box>
        <Box component="span" sx={{ fontSize: 13, color: "text.secondary" }}>
          {metaDoJogo(jogo)}
        </Box>
      </Box>
      <Box sx={{ mt: "auto" }}>
        <SeletorStatus status={jogo.status} titulo={jogo.titulo} onEscolher={onMudarStatus} />
      </Box>
    </Painel>
  );
}
