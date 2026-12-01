"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { NOME_DO_STATUS, STATUS, type Status } from "@savepoint/core";
import { cantos, fontes } from "@savepoint/ui";

/** Os 5 status lado a lado: um clique muda. `rotuloId` aponta para o texto que nomeia o grupo. */
export function BotoesStatus({ status, onEscolher, rotuloId }: { status: Status; onEscolher: (s: Status) => void; rotuloId: string }) {
  return (
    <Box role="radiogroup" aria-labelledby={rotuloId} sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
      {STATUS.map((s) => {
        const marcado = s === status;
        return (
          <ButtonBase
            key={s}
            role="radio"
            aria-checked={marcado}
            onClick={() => !marcado && onEscolher(s)}
            sx={(t) => {
              const c = t.vars!.palette.sp;
              return {
                gap: 2,
                minHeight: 42,
                px: 3.5,
                clipPath: cantos(3),
                bgcolor: marcado ? c.status[s].fundo : c.superficie2,
                outline: marcado ? `2px solid ${c.status[s].tinta}` : "none",
                outlineOffset: -2,
                color: c.texto,
                fontFamily: fontes.pixel,
                fontWeight: 600,
                fontSize: 15,
                "&.Mui-focusVisible": { outline: `3px solid ${c.texto}`, outlineOffset: -3 },
              };
            }}
          >
            <Box component="span" aria-hidden sx={(t) => ({ width: 9, height: 9, bgcolor: t.vars!.palette.sp.status[s].tinta })} />
            {NOME_DO_STATUS[s]}
          </ButtonBase>
        );
      })}
    </Box>
  );
}
