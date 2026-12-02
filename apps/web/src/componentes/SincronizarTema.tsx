"use client";

import { useColorScheme } from "@mui/material/styles";
import type { Tema } from "@savepoint/core";
import { useEffect } from "react";
import { usePerfil } from "@/hooks/usePerfil";

export const MODO_DO_TEMA: Record<Tema, "light" | "dark" | "system"> = { claro: "light", escuro: "dark", auto: "system" };

/** Aplica o tema salvo na conta (o navegador também guarda, para não piscar ao abrir). */
export function SincronizarTema() {
  const { data } = usePerfil();
  const { mode, setMode } = useColorScheme();
  useEffect(() => {
    if (data && mode && MODO_DO_TEMA[data.tema] !== mode) setMode(MODO_DO_TEMA[data.tema]);
  }, [data, mode, setMode]);
  return null;
}
