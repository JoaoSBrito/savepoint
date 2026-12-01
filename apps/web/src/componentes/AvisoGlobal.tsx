"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Snackbar from "@mui/material/Snackbar";
import { cantos, layout, sombraDura } from "@savepoint/ui";
import { useAvisos } from "@/stores/avisos";

/** Aviso escuro no rodapé, por 5 segundos, com uma ação opcional (ex.: Desfazer). */
export function AvisoGlobal() {
  const { aviso, fechar } = useAvisos();
  return (
    <Snackbar
      key={aviso?.id}
      open={Boolean(aviso)}
      autoHideDuration={aviso?.acao ? 6000 : 4000}
      onClose={(_e, motivo) => motivo !== "clickaway" && fechar()}
      anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      sx={{ bottom: { xs: `${layout.alturaBarraInferior + 16}px !important`, md: "24px !important" } }}
    >
      <Box sx={{ filter: sombraDura(4, "#120D18"), maxWidth: "calc(100vw - 32px)" }}>
        <Box
          role={aviso?.tipo === "erro" ? "alert" : "status"}
          sx={{ display: "flex", alignItems: "center", gap: 3, px: 4, py: 3, bgcolor: "#2A2133", color: "#F6EBDD", fontSize: 15, clipPath: cantos(4) }}
        >
          <Box component="span" aria-hidden sx={{ width: 10, height: 10, flexShrink: 0, bgcolor: aviso?.tipo === "erro" ? "#F28C7E" : "#9CD7A6" }} />
          <Box component="span" sx={{ flex: 1 }}>
            {aviso?.mensagem}
          </Box>
          {aviso?.acao && (
            <ButtonBase
              onClick={() => {
                aviso.acao?.aoClicar();
                fechar();
              }}
              sx={{ color: "#F5B54A", fontWeight: 700, fontSize: 15, px: 1, minHeight: 32, "&.Mui-focusVisible": { outline: "2px solid #F5B54A" } }}
            >
              {aviso.acao.rotulo}
            </ButtonBase>
          )}
        </Box>
      </Box>
    </Snackbar>
  );
}
