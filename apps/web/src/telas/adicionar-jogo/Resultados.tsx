"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import type { ResultadoBusca } from "@savepoint/core";
import { CapaJogo, fontes } from "@savepoint/ui";

/** Três quadradinhos pulando: “procurando…”. */
export function Procurando() {
  return (
    <Box role="status" sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, py: 8 }}>
      <Box
        aria-hidden
        sx={{
          display: "flex",
          gap: 2,
          alignItems: "flex-end",
          height: 28,
          "@keyframes pular": { "0%, 100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-6px)" } },
          "& span": { width: 14, height: 14, animation: "pular .9s steps(2) infinite" },
          "@media (prefers-reduced-motion: reduce)": { "& span": { animation: "none" } },
        }}
      >
        <Box component="span" sx={{ bgcolor: "sp.secundaria" }} />
        <Box component="span" sx={{ bgcolor: "sp.primaria", animationDelay: ".3s !important" }} />
        <Box component="span" sx={{ bgcolor: "sp.sucesso", animationDelay: ".6s !important" }} />
      </Box>
      <Typography sx={{ fontFamily: fontes.pixel, fontSize: 18 }}>Procurando na base de jogos…</Typography>
    </Box>
  );
}

export function Resultados({ resultados, nomeDaPlataforma, onEscolher }: { resultados: ResultadoBusca[]; nomeDaPlataforma: (id: string) => string; onEscolher: (r: ResultadoBusca) => void }) {
  return (
    <Box component="ul" aria-label="Resultados da busca" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column", gap: 2 }}>
      {resultados.map((r) => {
        const linha = [r.ano, r.estudio].filter(Boolean).join(" · ");
        const plataformas = r.plataformas.map(nomeDaPlataforma).join(", ");
        const tudoNaToca = r.plataformas.length > 0 && r.plataformas.every((p) => r.ja_na_toca.includes(p));
        const acao = tudoNaToca ? "Já está na toca" : r.ja_na_toca.length ? `Na toca: ${r.ja_na_toca.map(nomeDaPlataforma).join(", ")}` : "Escolher";
        return (
          <li key={r.id_externo}>
            <ButtonBase
              onClick={() => onEscolher(r)}
              disabled={tudoNaToca}
              aria-label={`${r.titulo}${r.ano ? ` (${r.ano})` : ""} — ${acao}`}
              sx={{
                width: "100%",
                justifyContent: "flex-start",
                textAlign: "left",
                gap: 3.5,
                p: 2.5,
                border: 2,
                borderColor: "sp.borda",
                bgcolor: "sp.superficie",
                color: "text.primary",
                "&:hover": { borderColor: "sp.primaria" },
                "&.Mui-focusVisible": { outline: 3, outlineColor: "text.primary", outlineOffset: -3 },
                "&.Mui-disabled": { opacity: 0.6 },
              }}
            >
              <CapaJogo titulo={r.titulo} url={r.capa_url} largura={48} canto={3} mostrarTitulo={false} />
              <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 0.5 }}>
                <Box component="span" sx={{ fontWeight: 700, fontSize: 16 }}>
                  {r.titulo}
                </Box>
                {linha && (
                  <Box component="span" sx={{ fontSize: 13, color: "text.secondary" }}>
                    {linha}
                  </Box>
                )}
                {plataformas && (
                  <Box component="span" sx={{ fontSize: 12, color: "text.secondary", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {plataformas}
                  </Box>
                )}
              </Box>
              <Box component="span" sx={{ fontWeight: 700, fontSize: 13, color: r.ja_na_toca.length ? "text.secondary" : "sp.secundaria", flexShrink: 0, maxWidth: 120, textAlign: "right" }}>
                {acao}
              </Box>
            </ButtonBase>
          </li>
        );
      })}
    </Box>
  );
}
