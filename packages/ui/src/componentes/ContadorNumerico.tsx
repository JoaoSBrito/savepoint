"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { fontes } from "../tokens";

export interface ContadorNumericoProps {
  valor: number;
  onChange: (valor: number) => void;
  passo: number;
  minimo?: number;
  formatar: (valor: number) => string;
  rotuloMenos: string;
  rotuloMais: string;
}

/** − valor + (horas jogadas, meta do ano). */
export function ContadorNumerico({ valor, onChange, passo, minimo = 0, formatar, rotuloMenos, rotuloMais }: ContadorNumericoProps) {
  const botao = {
    width: 44,
    height: 40,
    bgcolor: "sp.superficie2",
    color: "text.primary",
    fontFamily: fontes.pixel,
    fontSize: 20,
    "&.Mui-disabled": { opacity: 0.4 },
    "&.Mui-focusVisible": { outline: 3, outlineColor: "text.primary", outlineOffset: -3 },
  } as const;
  return (
    <Box sx={{ display: "inline-flex", alignItems: "center", border: 2, borderColor: "sp.borda", bgcolor: "sp.superficie" }}>
      <ButtonBase aria-label={rotuloMenos} disabled={valor - passo < minimo} onClick={() => onChange(Math.max(minimo, valor - passo))} sx={botao}>
        −
      </ButtonBase>
      <Box component="span" aria-live="polite" sx={{ minWidth: 84, px: 2, textAlign: "center", fontFamily: fontes.pixel, fontSize: 19 }}>
        {formatar(valor)}
      </Box>
      <ButtonBase aria-label={rotuloMais} onClick={() => onChange(valor + passo)} sx={botao}>
        +
      </ButtonBase>
    </Box>
  );
}
