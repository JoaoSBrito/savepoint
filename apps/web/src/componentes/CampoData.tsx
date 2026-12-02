"use client";

import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { Data } from "@savepoint/core";
import { ControleSegmentado } from "@savepoint/ui";
import { useId, useState } from "react";

export type ModoData = "hoje" | "outra" | "nao_lembro";

export interface CampoDataProps {
  rotulo: string;
  /** null = “não lembro” (ou ainda não escolhido, quando não se permite “não lembro”). */
  valor: Data | null;
  onChange: (valor: Data | null) => void;
  hoje: Data;
  /** Mostra a opção “Não lembro”. Sem ela, a data é obrigatória. */
  permitirNaoLembro?: boolean;
  /** A data mínima aceita (ex.: a conclusão não pode ser antes do início). */
  minimo?: Data | null;
  erro?: string | null;
}

/** De qual opção um valor salvo vem. */
export function modoDoValor(valor: Data | null, hoje: Data, permitirNaoLembro: boolean): ModoData | null {
  if (valor === null) return permitirNaoLembro ? "nao_lembro" : null;
  return valor === hoje ? "hoje" : "outra";
}

/** Data com três escolhas rápidas: Hoje · Outra data… · Não lembro. */
export function CampoData({ rotulo, valor, onChange, hoje, permitirNaoLembro = true, minimo, erro }: CampoDataProps) {
  const id = useId();
  // “Outra data” escolhida mas ainda sem data digitada: o modo vem da escolha, não do valor.
  const [escolhaPendente, setEscolhaPendente] = useState(false);
  const modo = escolhaPendente ? "outra" : modoDoValor(valor, hoje, permitirNaoLembro);

  const opcoes = [
    { valor: "hoje" as const, rotulo: "Hoje" },
    { valor: "outra" as const, rotulo: "Outra data…" },
    ...(permitirNaoLembro ? [{ valor: "nao_lembro" as const, rotulo: "Não lembro" }] : []),
  ];

  const escolher = (m: ModoData) => {
    if (m === "outra") {
      setEscolhaPendente(valor === null || valor === hoje);
      return;
    }
    setEscolhaPendente(false);
    onChange(m === "hoje" ? hoje : null);
  };

  return (
    <Box role="group" aria-labelledby={`${id}-rotulo`} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <Typography id={`${id}-rotulo`} component="span" sx={{ fontSize: 13, fontWeight: 700, color: "text.secondary" }}>
        {rotulo}
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 3 }}>
        <ControleSegmentado<ModoData> rotulo={rotulo} valor={modo} onChange={escolher} opcoes={opcoes} />
        {modo === "outra" && (
          <TextField
            type="date"
            size="small"
            value={escolhaPendente && valor === hoje ? "" : (valor ?? "")}
            onChange={(e) => {
              const v = e.target.value;
              if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
              setEscolhaPendente(false);
              onChange(v);
            }}
            slotProps={{ htmlInput: { "aria-label": `${rotulo}: data`, max: hoje, min: minimo ?? undefined } }}
            sx={{ width: 180 }}
          />
        )}
      </Box>
      {erro && (
        <Typography role="alert" sx={{ fontSize: 13, fontWeight: 700, color: "sp.erro" }}>
          {erro}
        </Typography>
      )}
    </Box>
  );
}
