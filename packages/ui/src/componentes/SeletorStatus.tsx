"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { NOME_DO_STATUS, STATUS, type Status } from "@savepoint/core";
import { useId, useState } from "react";
import { cantos, degrau, fontes, sombraDura } from "../tokens";

export interface SeletorStatusProps {
  status: Status;
  onEscolher: (status: Status) => void;
  /** Nome do jogo, para o rótulo acessível (“Mudar status de Celeste”). */
  titulo: string;
  tamanho?: "pequeno" | "medio";
}

/** O selo do status vira um botão: um clique abre os 5 status. */
export function SeletorStatus({ status, onEscolher, titulo, tamanho = "pequeno" }: SeletorStatusProps) {
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  const idMenu = useId();
  const pequeno = tamanho === "pequeno";
  return (
    <>
      <ButtonBase
        aria-haspopup="menu"
        aria-expanded={Boolean(ancora)}
        aria-controls={ancora ? idMenu : undefined}
        aria-label={`Status de ${titulo}: ${NOME_DO_STATUS[status]}. Mudar status`}
        onClick={(e) => setAncora(e.currentTarget)}
        sx={(t) => ({
          gap: 1.5,
          px: pequeno ? 2.5 : 3,
          minHeight: pequeno ? 32 : 40,
          clipPath: cantos(degrau.selo),
          bgcolor: t.vars!.palette.sp.status[status].fundo,
          color: "text.primary",
          fontFamily: fontes.pixel,
          fontWeight: 600,
          fontSize: pequeno ? 13 : 15,
          whiteSpace: "nowrap",
          "&.Mui-focusVisible": { outline: `3px solid ${t.vars!.palette.sp.texto}`, outlineOffset: -3 },
        })}
      >
        <Box component="span" aria-hidden sx={(t) => ({ width: 8, height: 8, bgcolor: t.vars!.palette.sp.status[status].tinta })} />
        {NOME_DO_STATUS[status]}
        <Box component="span" aria-hidden sx={{ fontSize: 10 }}>
          ▾
        </Box>
      </ButtonBase>
      <Menu
        id={idMenu}
        anchorEl={ancora}
        open={Boolean(ancora)}
        onClose={() => setAncora(null)}
        slotProps={{
          paper: {
            sx: (t) => ({
              mt: 1,
              borderRadius: 0,
              boxShadow: "none",
              bgcolor: "transparent",
              filter: sombraDura(4, t.vars!.palette.sp.sombra),
              overflow: "visible",
            }),
          },
          list: {
            sx: { bgcolor: "sp.superficie", clipPath: cantos(degrau.card), p: 1.5, minWidth: 190 },
          },
        }}
      >
        {STATUS.map((s) => (
          <MenuItem
            key={s}
            selected={s === status}
            onClick={() => {
              setAncora(null);
              if (s !== status) onEscolher(s);
            }}
            sx={(t) => ({
              gap: 2.5,
              minHeight: 40,
              fontWeight: 600,
              fontSize: 15,
              "&.Mui-selected, &.Mui-selected:hover": { bgcolor: t.vars!.palette.sp.status[s].fundo },
            })}
          >
            <Box component="span" aria-hidden sx={(t) => ({ width: 10, height: 10, bgcolor: t.vars!.palette.sp.status[s].base })} />
            {NOME_DO_STATUS[s]}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
