"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import type { ReactNode } from "react";

export interface OpcaoSegmentada<T extends string> {
  valor: T;
  rotulo: string;
  icone?: ReactNode;
}

export interface ControleSegmentadoProps<T extends string> {
  opcoes: readonly OpcaoSegmentada<T>[];
  valor: T | null;
  onChange: (valor: T) => void;
  rotulo: string;
  /** Só ícones (o rótulo fica para leitores de tela). */
  compacto?: boolean;
}

/** Botões lado a lado em que só um fica marcado (prioridade, grade/lista, tema). */
export function ControleSegmentado<T extends string>({ opcoes, valor, onChange, rotulo, compacto = false }: ControleSegmentadoProps<T>) {
  return (
    <Box role="radiogroup" aria-label={rotulo} sx={{ display: "inline-flex", border: 2, borderColor: "sp.borda", bgcolor: "sp.superficie", maxWidth: "100%" }}>
      {opcoes.map((o) => {
        const marcado = o.valor === valor;
        return (
          <ButtonBase
            key={o.valor}
            role="radio"
            aria-checked={marcado}
            aria-label={compacto ? o.rotulo : undefined}
            title={compacto ? o.rotulo : undefined}
            onClick={() => onChange(o.valor)}
            sx={{
              minHeight: 40,
              minWidth: compacto ? 44 : undefined,
              px: compacto ? 0 : 4,
              gap: 2,
              fontFamily: "inherit",
              fontWeight: 700,
              fontSize: 14,
              color: "text.primary",
              bgcolor: marcado ? "sp.primaria" : "transparent",
              "&:hover": { bgcolor: marcado ? "sp.primaria" : "sp.superficie2" },
              "&.Mui-focusVisible": { outline: 3, outlineColor: "text.primary", outlineOffset: -3 },
              ...(marcado && { color: "sp.sobrePrimaria" }),
            }}
          >
            {o.icone}
            {!compacto && o.rotulo}
          </ButtonBase>
        );
      })}
    </Box>
  );
}
