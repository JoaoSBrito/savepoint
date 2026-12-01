"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import Typography from "@mui/material/Typography";
import { BotaoPixel, cantos, Coracoes, IconePixel, sombraDura } from "@savepoint/ui";
import { useState } from "react";
import { useAtualizarJogo } from "@/hooks/useJogos";
import type { Jogo } from "@/services/jogos";

function Conteudo({ jogo, onFechar }: { jogo: Jogo; onFechar: () => void }) {
  const atualizar = useAtualizarJogo();
  const [nota, setNota] = useState<number | null>(jogo.nota);
  return (
    <Box sx={{ bgcolor: "sp.superficie", clipPath: cantos(8), p: 7, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, textAlign: "center" }}>
      <Box sx={{ color: "sp.primaria", display: "flex" }}>
        <IconePixel nome="coracao" tamanho={56} />
      </Box>
      <Typography id="zerado-titulo" variant="h2" sx={{ fontSize: 26 }}>
        Jogo zerado!
      </Typography>
      <Typography sx={{ color: "text.secondary", lineHeight: 1.5 }}>{jogo.titulo} agora descansa na sua estante de troféus. Que nota você dá?</Typography>
      <Coracoes valor={nota ?? 0} onChange={setNota} rotulo="Nota de 1 a 5 corações" />
      <Box sx={{ display: "flex", gap: 3, mt: 2, flexWrap: "wrap", justifyContent: "center" }}>
        <Button onClick={onFechar} sx={{ border: 2, borderColor: "sp.borda", color: "text.primary", px: 4, minHeight: 44 }}>
          Depois
        </Button>
        <BotaoPixel
          disabled={nota === null}
          onClick={() => {
            atualizar.mutate({ id: jogo.id, campos: { nota } });
            onFechar();
          }}
        >
          Salvar nota
        </BotaoPixel>
      </Box>
    </Box>
  );
}

/** Comemoração ao zerar um jogo, já pedindo a nota. */
export function DialogoZerado({ jogo, onFechar }: { jogo: Jogo | null; onFechar: () => void }) {
  return (
    <Dialog
      open={Boolean(jogo)}
      onClose={onFechar}
      aria-labelledby="zerado-titulo"
      slotProps={{
        paper: { sx: (t) => ({ bgcolor: "transparent", boxShadow: "none", borderRadius: 0, filter: sombraDura(6, t.vars!.palette.sp.sombra), m: 3, maxWidth: 440, width: "100%" }) },
        backdrop: { sx: { bgcolor: "sp.veu" } },
      }}
    >
      {jogo && <Conteudo key={jogo.id} jogo={jogo} onFechar={onFechar} />}
    </Dialog>
  );
}
