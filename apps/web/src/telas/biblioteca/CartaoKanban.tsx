"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Divider from "@mui/material/Divider";
import ListSubheader from "@mui/material/ListSubheader";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { NOME_DO_STATUS, STATUS, type Status } from "@savepoint/core";
import { CapaJogo, cantos, fontes, sombraDura } from "@savepoint/ui";
import Link from "next/link";
import { useId, useState, type DragEvent } from "react";
import type { Jogo } from "@/services/jogos";
import { metaDoJogo } from "./textos";

export interface AcoesDoCartao {
  onMover: (status: Status) => void;
  /** Só na fila: sobe/desce uma posição. Ausente quando não dá para reordenar. */
  onSubir?: () => void;
  onDescer?: () => void;
}

export interface CartaoKanbanProps extends AcoesDoCartao {
  jogo: Jogo;
  posicao?: number;
  /** Último da fila (não dá para descer). */
  ultimo?: boolean;
  arrastavel?: boolean;
  arrastando?: boolean;
  /** Marca o cartão como destino da reordenação (linha acima dele). */
  alvo?: boolean;
  onDragStart?: (e: DragEvent) => void;
  onDragEnd?: () => void;
  onDragOver?: (e: DragEvent) => void;
  onDrop?: (e: DragEvent) => void;
}

const botaoMini = { width: 32, height: 32, flexShrink: 0, bgcolor: "sp.superficie2", color: "text.primary", fontFamily: fontes.pixel, fontSize: 13, "&.Mui-disabled": { opacity: 0.35 }, "&.Mui-focusVisible": { outline: 3, outlineColor: "text.primary", outlineOffset: -3 } } as const;

export function CartaoKanban({ jogo, posicao, ultimo, arrastavel, arrastando, alvo, onMover, onSubir, onDescer, onDragStart, onDragEnd, onDragOver, onDrop }: CartaoKanbanProps) {
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  const idMenu = useId();
  const naFila = jogo.status === "quero_jogar";
  const fechar = () => setAncora(null);

  return (
    <Box
      sx={(t) => ({ filter: sombraDura(3, t.vars!.palette.sp.sombra), opacity: arrastando ? 0.4 : 1, borderTop: alvo ? `3px solid ${t.vars!.palette.sp.status.quero_jogar.tinta}` : "3px solid transparent" })}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <Box
        component="article"
        aria-label={jogo.titulo}
        draggable={arrastavel}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        sx={{ bgcolor: "sp.superficie", clipPath: cantos(6), p: 2, display: "flex", gap: 2.5, alignItems: "center", cursor: arrastavel ? "grab" : "default" }}
      >
        <Box sx={{ position: "relative", flexShrink: 0 }}>
          <CapaJogo titulo={jogo.titulo} url={jogo.capaUrl} largura={38} canto={3} mostrarTitulo={false} />
          {posicao !== undefined && (
            <Box component="span" sx={{ position: "absolute", left: 0, top: 0, px: 1, bgcolor: "sp.texto", color: "sp.fundo", fontFamily: fontes.pixel, fontSize: 11 }}>
              #{posicao}
            </Box>
          )}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 0.5 }}>
          <Box component={Link} href={`/jogos/${jogo.id}`} draggable={false} sx={{ fontWeight: 700, fontSize: 14, color: "text.primary", textDecoration: "none", overflowWrap: "anywhere", "&:hover": { textDecoration: "underline" } }}>
            {jogo.titulo}
          </Box>
          <Box component="span" sx={{ fontSize: 12, color: "text.secondary" }}>
            {metaDoJogo(jogo)}
          </Box>
        </Box>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <ButtonBase aria-haspopup="menu" aria-expanded={Boolean(ancora)} aria-controls={ancora ? idMenu : undefined} aria-label={`Mover ${jogo.titulo}`} onClick={(e) => setAncora(e.currentTarget)} sx={botaoMini}>
            ⋯
          </ButtonBase>
          {naFila && onSubir && (
            <ButtonBase aria-label={`Subir ${jogo.titulo} na fila`} disabled={posicao === 1} onClick={onSubir} sx={botaoMini}>
              ▲
            </ButtonBase>
          )}
        </Box>
      </Box>
      <Menu
        id={idMenu}
        anchorEl={ancora}
        open={Boolean(ancora)}
        onClose={fechar}
        slotProps={{
          paper: { sx: (t) => ({ mt: 1, borderRadius: 0, boxShadow: "none", bgcolor: "transparent", filter: sombraDura(4, t.vars!.palette.sp.sombra), overflow: "visible" }) },
          list: { sx: { bgcolor: "sp.superficie", clipPath: cantos(6), p: 1.5, minWidth: 200 } },
        }}
      >
        <ListSubheader sx={{ bgcolor: "transparent", lineHeight: "32px", fontWeight: 700, fontSize: 12, color: "text.secondary" }}>Mover para</ListSubheader>
        {STATUS.filter((s) => s !== jogo.status).map((s) => (
          <MenuItem
            key={s}
            onClick={() => {
              fechar();
              onMover(s);
            }}
            sx={{ gap: 2.5, minHeight: 40, fontWeight: 600, fontSize: 15 }}
          >
            <Box component="span" aria-hidden sx={(t) => ({ width: 10, height: 10, bgcolor: t.vars!.palette.sp.status[s].base })} />
            {NOME_DO_STATUS[s]}
          </MenuItem>
        ))}
        {naFila && (onSubir || onDescer) && <Divider />}
        {naFila && onSubir && (
          <MenuItem disabled={posicao === 1} onClick={() => { fechar(); onSubir(); }} sx={{ minHeight: 40, fontSize: 15 }}>
            Subir na fila
          </MenuItem>
        )}
        {naFila && onDescer && (
          <MenuItem disabled={ultimo} onClick={() => { fechar(); onDescer(); }} sx={{ minHeight: 40, fontSize: 15 }}>
            Descer na fila
          </MenuItem>
        )}
      </Menu>
    </Box>
  );
}
