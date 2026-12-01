"use client";

import Box from "@mui/material/Box";
import { formatarHoras, haQuantoTempo, hojeEmSaoPaulo, progresso, type Status } from "@savepoint/core";
import { BlocosProgresso, BotaoPixel, CapaJogo, fontes, Painel, SeletorStatus } from "@savepoint/ui";
import Link from "next/link";
import type { Jogo } from "@/services/jogos";

/** Linha de apoio: “32 h · último jogo ontem · 70% da duração média”. */
export function resumoDoJogando(j: Jogo, hoje = hojeEmSaoPaulo()): string {
  const partes = [formatarHoras(j.minutosJogados)];
  if (j.ultimaSessaoEm) partes.push(`último jogo ${haQuantoTempo(j.ultimaSessaoEm, hoje)}`);
  const p = progresso(j.minutosJogados, j.duracaoMediaMin);
  if (p !== null) partes.push(j.duracaoMediaMin && j.minutosJogados > j.duracaoMediaMin ? "passou da duração média" : `${Math.round(p * 100)}% da duração média`);
  return partes.join(" · ");
}

export function CardJogando({ jogo, onRegistrar, onMudarStatus }: { jogo: Jogo; onRegistrar: () => void; onMudarStatus: (s: Status) => void }) {
  const p = progresso(jogo.minutosJogados, jogo.duracaoMediaMin);
  return (
    <Painel component="article" sx={{ p: 3.5, display: "flex", gap: 4.5, height: "100%", boxSizing: "border-box" }}>
      <Box sx={{ width: { xs: 88, sm: 112 }, flexShrink: 0 }}>
        <CapaJogo titulo={jogo.titulo} url={jogo.capaUrl} />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2.5 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2, flexWrap: "wrap" }}>
          <Box sx={{ minWidth: 0 }}>
            <Box component={Link} href={`/jogos/${jogo.id}`} sx={{ display: "block", fontFamily: fontes.pixel, fontWeight: 600, fontSize: 21, lineHeight: 1.15, color: "text.primary", textDecoration: "none", "&:hover": { textDecoration: "underline" } }}>
              {jogo.titulo}
            </Box>
            <Box component="span" sx={{ fontSize: 14, color: "text.secondary" }}>
              {[jogo.plataformaNome, jogo.generos[0]].filter(Boolean).join(" · ")}
            </Box>
          </Box>
          <SeletorStatus status={jogo.status} titulo={jogo.titulo} onEscolher={onMudarStatus} />
        </Box>
        {p !== null && <BlocosProgresso fracao={p} rotulo={`${Math.round(p * 100)}% da duração média`} />}
        <Box component="span" sx={{ fontSize: 13, color: "text.secondary" }}>
          {resumoDoJogando(jogo)}
        </Box>
        <Box sx={{ display: "flex", gap: 2.5, mt: "auto", flexWrap: "wrap" }}>
          <BotaoPixel onClick={onRegistrar} sx={{ minHeight: 40, fontSize: 15, px: 3.5 }}>
            + Registrar sessão
          </BotaoPixel>
          <Box component={Link} href={`/jogos/${jogo.id}`} sx={{ display: "flex", alignItems: "center", minHeight: 40, px: 3, border: 2, borderColor: "sp.borda", boxSizing: "border-box", color: "text.primary", textDecoration: "none", fontWeight: 700, fontSize: 14 }}>
            Detalhes
          </Box>
        </Box>
      </Box>
    </Painel>
  );
}
