"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import Typography from "@mui/material/Typography";
import { BotaoPixel, cantos, sombraDura } from "@savepoint/ui";

export function DialogoRemover({ titulo, aberto, removendo, onFechar, onConfirmar }: { titulo: string; aberto: boolean; removendo: boolean; onFechar: () => void; onConfirmar: () => void }) {
  return (
    <Dialog
      open={aberto}
      onClose={onFechar}
      aria-labelledby="remover-titulo"
      slotProps={{
        paper: { sx: (t) => ({ bgcolor: "transparent", boxShadow: "none", borderRadius: 0, filter: sombraDura(4, t.vars!.palette.sp.sombra), m: 4, maxWidth: 420, width: "100%" }) },
        backdrop: { sx: { bgcolor: "sp.veu" } },
      }}
    >
      <Box sx={{ bgcolor: "sp.superficie", clipPath: cantos(8), p: 6, display: "flex", flexDirection: "column", gap: 3 }}>
        <Typography id="remover-titulo" variant="h2" sx={{ fontSize: 22 }}>
          Remover {titulo} da toca?
        </Typography>
        <Typography sx={{ color: "text.secondary", lineHeight: 1.5 }}>
          As horas, sessões e anotações desse jogo serão apagadas. Se só quer dar um tempo, marque como Pausado.
        </Typography>
        <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2.5, mt: 2, flexWrap: "wrap" }}>
          <Button onClick={onFechar} sx={{ border: 2, borderColor: "sp.borda", color: "text.primary", px: 4, minHeight: 44 }}>
            Cancelar
          </Button>
          <BotaoPixel variante="perigo" onClick={onConfirmar} disabled={removendo}>
            {removendo ? "Removendo…" : "Remover"}
          </BotaoPixel>
        </Box>
      </Box>
    </Dialog>
  );
}
