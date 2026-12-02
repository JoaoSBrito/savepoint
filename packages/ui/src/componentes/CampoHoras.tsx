"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import InputBase from "@mui/material/InputBase";
import { useEffect, useRef, useState } from "react";
import { fontes } from "../tokens";

export interface CampoHorasProps {
  /** Total em minutos. */
  valor: number;
  onChange: (minutos: number) => void;
  /** Nome do campo, para leitores de tela (“Horas jogadas”). */
  rotulo: string;
  /** Quanto o − e o + mudam, em minutos. */
  passo: number;
  minimo?: number;
  maximo?: number;
  rotuloMenos: string;
  rotuloMais: string;
}

const partes = (minutos: number) => ({ h: String(Math.floor(minutos / 60)), m: String(minutos % 60) });

/** Tempo digitável em horas e minutos, com − / + para ajustes rápidos. */
export function CampoHoras({ valor, onChange, rotulo, passo, minimo = 0, maximo = 99_999 * 60, rotuloMenos, rotuloMais }: CampoHorasProps) {
  const [texto, setTexto] = useState(() => partes(valor));
  const emitido = useRef(valor);

  // Mudou por fora (− / +, atalhos, descartar): mostra o valor novo.
  useEffect(() => {
    if (valor === emitido.current) return;
    emitido.current = valor;
    setTexto(partes(valor));
  }, [valor]);

  const limitar = (total: number) => Math.min(maximo, Math.max(minimo, total));
  const emitir = (total: number) => {
    emitido.current = total;
    onChange(total);
  };

  const digitar = (campo: "h" | "m", bruto: string) => {
    const limpo = bruto.replace(/\D/g, "").slice(0, campo === "h" ? 5 : 2);
    const novo = { ...texto, [campo]: limpo };
    setTexto(novo);
    const total = Number(novo.h || 0) * 60 + Number(novo.m || 0);
    if (total >= minimo && total <= maximo) emitir(total);
  };

  // Ao sair do campo, arruma o que ficou (vazio vira 0, minutos acima de 59, fora dos limites).
  const arrumar = () => {
    const total = limitar(Number(texto.h || 0) * 60 + Number(texto.m || 0));
    setTexto(partes(total));
    if (total !== emitido.current) emitir(total);
  };

  const mudarPor = (delta: number) => {
    const total = limitar(valor + delta);
    emitido.current = total;
    setTexto(partes(total));
    onChange(total);
  };

  const botao = {
    width: 44,
    height: 40,
    flexShrink: 0,
    bgcolor: "sp.superficie2",
    color: "text.primary",
    fontFamily: fontes.pixel,
    fontSize: 20,
    "&.Mui-disabled": { opacity: 0.4 },
    "&.Mui-focusVisible": { outline: 3, outlineColor: "text.primary", outlineOffset: -3 },
  } as const;
  const campo = {
    fontFamily: fontes.pixel,
    fontSize: 19,
    color: "text.primary",
    "& input": { p: 0, height: 28, textAlign: "right" },
    "&.Mui-focused": { outline: 2, outlineColor: "sp.primaria", outlineOffset: 2 },
  } as const;
  const unidade = { fontFamily: fontes.pixel, fontSize: 15, color: "text.secondary", ml: 1, mr: 2 } as const;
  const largura = (texto: string, minimo: number) => `${Math.max(minimo, texto.length) + 0.5}ch`;

  return (
    <Box role="group" aria-label={rotulo} sx={{ display: "inline-flex", alignItems: "center", border: 2, borderColor: "sp.borda", bgcolor: "sp.superficie", maxWidth: "100%" }}>
      <ButtonBase aria-label={rotuloMenos} disabled={valor - passo < minimo} onClick={() => mudarPor(-passo)} sx={botao}>
        −
      </ButtonBase>
      <Box sx={{ display: "inline-flex", alignItems: "baseline", px: 2 }}>
        <InputBase
          value={texto.h}
          onChange={(e) => digitar("h", e.target.value)}
          onBlur={arrumar}
          onFocus={(e) => e.target.select()}
          inputProps={{ inputMode: "numeric", "aria-label": `${rotulo}: horas`, style: { width: largura(texto.h, 2) } }}
          sx={campo}
        />
        <Box component="span" aria-hidden sx={unidade}>
          h
        </Box>
        <InputBase
          value={texto.m}
          onChange={(e) => digitar("m", e.target.value)}
          onBlur={arrumar}
          onFocus={(e) => e.target.select()}
          inputProps={{ inputMode: "numeric", "aria-label": `${rotulo}: minutos`, style: { width: largura(texto.m, 2) } }}
          sx={campo}
        />
        <Box component="span" aria-hidden sx={{ ...unidade, mr: 0 }}>
          min
        </Box>
      </Box>
      <ButtonBase aria-label={rotuloMais} disabled={valor >= maximo} onClick={() => mudarPor(passo)} sx={botao}>
        +
      </ButtonBase>
    </Box>
  );
}
