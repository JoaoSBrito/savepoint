"use client";

import Box from "@mui/material/Box";
import { formatarHoras, NOME_DA_PRIORIDADE, type Status } from "@savepoint/core";
import { CapaJogo, Coracoes, SeletorStatus } from "@savepoint/ui";
import Link from "next/link";
import type { Jogo } from "@/services/jogos";
import { metaDoJogo } from "./textos";

const COLUNAS = { xs: "44px minmax(0, 1fr) auto", md: "44px minmax(0, 2fr) 1fr 1fr 90px 70px 130px 150px" };
const soDesktop = { display: { xs: "none", md: "block" } } as const;

export function ListaJogos({ jogos, onMudarStatus }: { jogos: Jogo[]; onMudarStatus: (j: Jogo, s: Status) => void }) {
  return (
    <Box sx={{ bgcolor: "sp.superficie", border: 2, borderColor: "sp.borda" }}>
      <Box aria-hidden sx={{ display: { xs: "none", md: "grid" }, gridTemplateColumns: COLUNAS.md, gap: 4, alignItems: "center", px: 4, py: 3, borderBottom: 2, borderColor: "sp.borda", fontSize: 13, fontWeight: 700, color: "text.secondary" }}>
        <span />
        <span>Jogo</span>
        <span>Plataforma</span>
        <span>Gênero</span>
        <span>Prioridade</span>
        <span>Horas</span>
        <span>Nota</span>
        <span>Status</span>
      </Box>
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
        {jogos.map((j) => (
          <Box
            component="li"
            key={j.id}
            sx={{ display: "grid", gridTemplateColumns: COLUNAS, gap: { xs: 3, md: 4 }, alignItems: "center", px: { xs: 3, md: 4 }, py: 2.5, borderBottom: 1, borderColor: "sp.superficie2", "&:last-of-type": { borderBottom: 0 } }}
          >
            <CapaJogo titulo={j.titulo} url={j.capaUrl} largura={40} canto={3} mostrarTitulo={false} />
            <Box sx={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 0.5 }}>
              <Box component={Link} href={`/jogos/${j.id}`} sx={{ color: "text.primary", fontWeight: 700, textDecoration: "none", "&:hover": { textDecoration: "underline" } }}>
                {j.titulo}
              </Box>
              <Box component="span" sx={{ display: { xs: "block", md: "none" }, fontSize: 13, color: "text.secondary" }}>
                {metaDoJogo(j)}
              </Box>
            </Box>
            <Box component="span" sx={{ ...soDesktop, fontSize: 14 }}>
              {j.plataformaNome}
            </Box>
            <Box component="span" sx={{ ...soDesktop, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {j.generos.join(", ") || "—"}
            </Box>
            <Box component="span" sx={{ ...soDesktop, fontSize: 14 }}>
              {j.status === "quero_jogar" && j.prioridade ? NOME_DA_PRIORIDADE[j.prioridade] : "—"}
            </Box>
            <Box component="span" sx={{ ...soDesktop, fontFamily: "var(--fonte-pixel, monospace)", fontSize: 15 }}>
              {j.minutosJogados ? formatarHoras(j.minutosJogados) : "—"}
            </Box>
            <Box sx={soDesktop}>{j.nota ? <Coracoes valor={j.nota} tamanho={14} /> : <Box component="span" sx={{ color: "text.secondary" }}>—</Box>}</Box>
            <SeletorStatus status={j.status} titulo={j.titulo} onEscolher={(s) => onMudarStatus(j, s)} />
          </Box>
        ))}
      </Box>
    </Box>
  );
}
