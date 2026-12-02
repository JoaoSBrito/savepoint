"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { formatarDataCurta, hojeEmSaoPaulo } from "@savepoint/core";
import { BotaoPixel, fontes } from "@savepoint/ui";
import { useLinhaDoTempo } from "@/hooks/useJogos";

export function LinhaDoTempo({ jogoId, onRegistrar }: { jogoId: string; onRegistrar: () => void }) {
  const { data, isPending, isError, refetch } = useLinhaDoTempo(jogoId);
  const hoje = hojeEmSaoPaulo();
  return (
    <Box component="section" aria-labelledby="titulo-linha" sx={{ display: "flex", flexDirection: "column", gap: 3, pt: 5, borderTop: 2, borderColor: "sp.borda", borderTopStyle: "dashed" }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 3, flexWrap: "wrap" }}>
        <Typography id="titulo-linha" variant="h2">
          Linha do tempo
        </Typography>
        <BotaoPixel onClick={onRegistrar} sx={{ minHeight: 40, fontSize: 15, px: 3.5 }}>
          + Registrar sessão
        </BotaoPixel>
      </Box>
      {isPending ? (
        <Box aria-busy aria-label="Carregando a linha do tempo" sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} sx={{ height: 40, bgcolor: "sp.superficie2" }} />
          ))}
        </Box>
      ) : isError ? (
        <Typography role="alert" sx={{ color: "text.secondary" }}>
          Não foi possível carregar a linha do tempo.{" "}
          <Box component="button" onClick={() => void refetch()} sx={{ border: 0, p: 0, bgcolor: "transparent", color: "sp.secundaria", font: "inherit", fontWeight: 700, cursor: "pointer" }}>
            Tentar de novo
          </Box>
        </Typography>
      ) : (
        <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0 }}>
          {data.map((item) => (
            <Box component="li" key={item.chave} sx={{ display: "flex", gap: 3.5, py: 2.5, borderBottom: 1, borderColor: "sp.superficie2" }}>
              <Box aria-hidden sx={(t) => ({ width: 12, height: 12, mt: 1, flexShrink: 0, bgcolor: t.vars!.palette.sp.status[item.status].base })} />
              <Box component="span" sx={{ width: 88, flexShrink: 0, fontFamily: fontes.pixel, fontSize: 14, color: "text.secondary" }}>
                {formatarDataCurta(item.data, hoje)}
              </Box>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5, minWidth: 0 }}>
                <Box component="strong" sx={{ fontSize: 15 }}>
                  {item.titulo}
                </Box>
                {item.nota && (
                  <Box component="span" sx={{ fontSize: 14, color: "text.secondary" }}>
                    {item.nota}
                  </Box>
                )}
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}
