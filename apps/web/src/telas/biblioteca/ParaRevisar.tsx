"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { cantos } from "@savepoint/ui";
import Link from "next/link";
import { useState } from "react";
import type { Jogo } from "@/services/jogos";

const VISIVEIS = 6;

/** Jogos zerados cuja data de conclusão foi preenchida com o dia do cadastro e ainda não foi conferida. */
export function ParaRevisar({ jogos }: { jogos: readonly Jogo[] }) {
  const [todos, setTodos] = useState(false);
  const lista = jogos.filter((j) => j.revisarConclusao && j.status === "concluido").sort((a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"));
  if (!lista.length) return null;
  const mostrados = todos ? lista : lista.slice(0, VISIVEIS);

  return (
    <Box component="section" aria-labelledby="titulo-revisar" sx={{ display: "flex", flexDirection: "column", gap: 2.5, p: 4, bgcolor: (t) => t.vars!.palette.sp.status.pausado.fundo, clipPath: cantos(6) }}>
      <Typography id="titulo-revisar" component="h2" sx={{ fontWeight: 700, fontSize: 16 }}>
        {lista.length === 1 ? "1 jogo zerado com a data para conferir" : `${lista.length} jogos zerados com a data para conferir`}
      </Typography>
      <Typography sx={{ fontSize: 14 }}>
        A data de conclusão deles foi preenchida com o dia em que entraram na toca. Abra cada um e escolha o dia certo, ou confirme se já estiver certo.
      </Typography>
      <Box component="ul" sx={{ m: 0, p: 0, listStyle: "none", display: "flex", flexWrap: "wrap", gap: 2 }}>
        {mostrados.map((j) => (
          <li key={j.id}>
            <Box
              component={Link}
              href={`/jogos/${j.id}`}
              sx={{ display: "inline-flex", alignItems: "center", minHeight: 36, px: 3, bgcolor: "background.paper", color: "text.primary", fontWeight: 700, fontSize: 14, textDecoration: "none", clipPath: cantos(4), "&:hover": { color: "sp.secundaria" } }}
            >
              {j.titulo}
            </Box>
          </li>
        ))}
      </Box>
      {lista.length > VISIVEIS && (
        <ButtonBase onClick={() => setTodos((t) => !t)} sx={{ alignSelf: "flex-start", minHeight: 32, color: "sp.secundaria", fontWeight: 700, fontSize: 14 }}>
          {todos ? "Mostrar menos" : `Ver todos (${lista.length})`}
        </ButtonBase>
      )}
    </Box>
  );
}
