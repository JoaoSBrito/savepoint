"use client";

import Box from "@mui/material/Box";
import Button, { type ButtonProps } from "@mui/material/Button";
import { forwardRef } from "react";
import { cantos, degrau, fontes, sombraDura } from "../tokens";

export type VarianteBotao = "primario" | "secundario" | "perigo";

export interface BotaoPixelProps extends Omit<ButtonProps, "variant" | "color" | "size"> {
  variante?: VarianteBotao;
  tamanho?: "medio" | "grande";
  /** Ocupa a largura toda do contêiner. */
  larguraTotal?: boolean;
  href?: string;
}

/**
 * Botão com cantos em degrau e sombra dura. Ao passar o mouse ele sobe 1 px;
 * ao pressionar, “afunda” sobre a sombra como um botão de fliperama.
 */
export const BotaoPixel = forwardRef<HTMLButtonElement, BotaoPixelProps>(function BotaoPixel(
  { variante = "primario", tamanho = "medio", larguraTotal = false, sx, disabled, ...resto },
  ref,
) {
  const altura = tamanho === "grande" ? 52 : 44;
  return (
    <Box
      sx={(t) => {
        const c = t.vars!.palette.sp;
        const sombra = variante === "primario" ? c.sombraPrimaria : variante === "perigo" ? c.sombraErro : c.sombra;
        return {
          display: larguraTotal ? "flex" : "inline-flex",
          width: larguraTotal ? "100%" : undefined,
          filter: disabled ? "none" : sombraDura(3, sombra),
          transition: "transform 80ms steps(2)",
          "&:hover": disabled ? undefined : { transform: "translate(-1px, -1px)" },
          "&:has(button:active)": { filter: "none", transform: "translate(3px, 3px)" },
        };
      }}
    >
      <Button
        ref={ref}
        disabled={disabled}
        fullWidth={larguraTotal}
        sx={[
          (t) => {
            const c = t.vars!.palette.sp;
            const cores =
              variante === "primario"
                ? { bg: c.primaria, fg: c.sobrePrimaria }
                : variante === "perigo"
                  ? { bg: c.erro, fg: c.sobreErro }
                  : { bg: c.superficie2, fg: c.texto };
            return {
              minHeight: altura,
              px: tamanho === "grande" ? 7 : 5.5,
              clipPath: cantos(degrau.controle),
              bgcolor: cores.bg,
              color: cores.fg,
              fontFamily: fontes.pixel,
              fontWeight: 700,
              fontSize: tamanho === "grande" ? 18 : 16,
              "&:hover": { bgcolor: cores.bg },
              "&.Mui-disabled": { bgcolor: c.superficie2, color: c.textoSuave, opacity: 0.7 },
              "&.Mui-focusVisible": { outline: `3px solid ${c.texto}`, outlineOffset: -3 },
            };
          },
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
        {...resto}
      />
    </Box>
  );
});
