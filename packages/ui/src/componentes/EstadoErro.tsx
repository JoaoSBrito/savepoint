"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

export interface EstadoErroProps {
  mensagem: string;
  /** Mostra o botão “Tentar de novo”. */
  onTentarDeNovo?: () => void;
}

/** Erro: tranquiliza primeiro (os dados estão seguros) e oferece uma saída. */
export function EstadoErro({ mensagem, onTentarDeNovo }: EstadoErroProps) {
  return (
    <Box role="alert" sx={{ display: "flex", flexDirection: "column", gap: 2, p: 5, borderTop: 6, borderColor: "sp.erro", bgcolor: "sp.superficie" }}>
      <Typography sx={{ fontWeight: 700 }}>{mensagem}</Typography>
      <Typography sx={{ color: "text.secondary", fontSize: 14 }}>Seus dados estão seguros.</Typography>
      {onTentarDeNovo && (
        <Button onClick={onTentarDeNovo} sx={{ alignSelf: "flex-start", border: 2, borderColor: "sp.borda", color: "text.primary", px: 4 }}>
          Tentar de novo
        </Button>
      )}
    </Box>
  );
}
