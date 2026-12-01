"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { NOTA_MAXIMA } from "@savepoint/core";
import { IconePixel } from "./IconePixel";

export interface CoracoesProps {
  /** 0 = sem nota. */
  valor: number;
  /** Sem onChange, só exibe a nota. */
  onChange?: (nota: number | null) => void;
  tamanho?: number;
  rotulo?: string;
}

/** Nota de 1 a 5 corações pixelados. Clicar de novo no mesmo coração limpa a nota. */
export function Coracoes({ valor, onChange, tamanho = 30, rotulo = "Nota pessoal" }: CoracoesProps) {
  const corDe = (n: number) => (n <= valor ? "sp.coracao" : "sp.coracaoVazio");
  if (!onChange) {
    return (
      <Box role="img" aria-label={valor ? `${valor} de ${NOTA_MAXIMA} corações` : "Sem nota"} sx={{ display: "inline-flex", gap: 0.5 }}>
        {Array.from({ length: NOTA_MAXIMA }, (_, i) => (
          <Box key={i} component="span" sx={{ color: corDe(i + 1), display: "flex" }}>
            <IconePixel nome="coracao" tamanho={tamanho} />
          </Box>
        ))}
      </Box>
    );
  }
  return (
    <Box role="radiogroup" aria-label={rotulo} sx={{ display: "inline-flex", gap: 0.5 }}>
      {Array.from({ length: NOTA_MAXIMA }, (_, i) => {
        const n = i + 1;
        return (
          <ButtonBase
            key={n}
            role="radio"
            aria-checked={n === valor}
            aria-label={n === 1 ? "1 coração" : `${n} corações`}
            onClick={() => onChange(n === valor ? null : n)}
            sx={{
              width: 44,
              height: 44,
              color: corDe(n),
              transition: "transform 80ms steps(2)",
              "&:hover": { transform: "translateY(-2px)" },
              "&.Mui-focusVisible": { outline: 3, outlineColor: "text.primary", outlineOffset: -3 },
            }}
          >
            <IconePixel nome="coracao" tamanho={tamanho} />
          </ButtonBase>
        );
      })}
    </Box>
  );
}
