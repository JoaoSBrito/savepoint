"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { agruparPorStatus, CARDS_POR_COLUNA, colocarAntesDe, descerNaFila, NOME_DO_STATUS, STATUS, subirNaFila, type Status } from "@savepoint/core";
import { cantos, fontes } from "@savepoint/ui";
import Link from "next/link";
import { useMemo, useState, type DragEvent } from "react";
import type { Jogo } from "@/services/jogos";
import { CartaoKanban } from "./CartaoKanban";

export interface KanbanProps {
  /** Jogos visíveis (já filtrados). */
  jogos: Jogo[];
  /** A fila inteira, na ordem, para reordenar sem perder quem está escondido por filtro. */
  filaCompleta: string[];
  /** Com filtros ligados a reordenação fica desligada (a fila visível estaria incompleta). */
  podeReordenar: boolean;
  onMover: (jogo: Jogo, status: Status) => void;
  onReordenar: (ids: string[]) => void;
}

const TIPO_ARRASTE = "application/x-savepoint-jogo";

function useColunas(jogos: Jogo[]) {
  return useMemo(() => agruparPorStatus(jogos), [jogos]);
}

function acoesDaFila(jogo: Jogo, p: KanbanProps) {
  if (jogo.status !== "quero_jogar" || !p.podeReordenar) return {};
  return {
    onSubir: () => p.onReordenar(subirNaFila(p.filaCompleta, jogo.id)),
    onDescer: () => p.onReordenar(descerNaFila(p.filaCompleta, jogo.id)),
  };
}

/** Desktop: 5 colunas lado a lado, com arrastar e soltar. */
function Colunas(p: KanbanProps) {
  const colunas = useColunas(p.jogos);
  const [arrastando, setArrastando] = useState<Jogo | null>(null);
  const [sobre, setSobre] = useState<{ coluna: Status; antesDe: string | null } | null>(null);
  const [expandidas, setExpandidas] = useState<Partial<Record<Status, boolean>>>({});

  const terminar = () => {
    setArrastando(null);
    setSobre(null);
  };
  const aceitar = (e: DragEvent, coluna: Status, antesDe: string | null) => {
    if (!arrastando) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "move";
    if (sobre?.coluna !== coluna || sobre.antesDe !== antesDe) setSobre({ coluna, antesDe });
  };
  const soltar = (e: DragEvent, coluna: Status, antesDe: string | null) => {
    e.preventDefault();
    e.stopPropagation();
    const jogo = arrastando;
    terminar();
    if (!jogo) return;
    if (jogo.status !== coluna) return p.onMover(jogo, coluna);
    if (coluna === "quero_jogar" && p.podeReordenar) {
      const nova = colocarAntesDe(p.filaCompleta, jogo.id, antesDe);
      if (nova.join() !== p.filaCompleta.join()) p.onReordenar(nova);
    }
  };

  return (
    <Box sx={{ overflowX: "auto", pb: 2, mx: { md: -2 }, px: { md: 2 } }}>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(196px, 1fr))", gap: 3.5, minWidth: 1036, alignItems: "start" }}>
        {STATUS.map((status) => {
          const cards = colunas[status];
          const visiveis = expandidas[status] ? cards : cards.slice(0, CARDS_POR_COLUNA);
          const ehDestino = Boolean(arrastando && sobre?.coluna === status && arrastando.status !== status);
          const reordenando = Boolean(arrastando && status === "quero_jogar" && arrastando.status === "quero_jogar" && p.podeReordenar);
          return (
            <Box
              key={status}
              component="section"
              aria-label={`${NOME_DO_STATUS[status]}, ${cards.length} ${cards.length === 1 ? "jogo" : "jogos"}`}
              onDragOver={(e) => aceitar(e, status, null)}
              onDrop={(e) => soltar(e, status, null)}
              sx={(t) => ({
                minHeight: 520,
                p: 2.5,
                display: "flex",
                flexDirection: "column",
                gap: 2.5,
                bgcolor: `color-mix(in srgb, ${t.vars!.palette.sp.status[status].base} 12%, ${t.vars!.palette.sp.fundo})`,
                outline: ehDestino ? `3px dashed ${t.vars!.palette.sp.status[status].tinta}` : "none",
                outlineOffset: -3,
              })}
            >
              <Box sx={(t) => ({ display: "flex", alignItems: "center", justifyContent: "space-between", px: 1, pb: 1.5, borderBottom: `3px solid ${t.vars!.palette.sp.status[status].base}` })}>
                <Box component="h2" sx={{ m: 0, display: "flex", alignItems: "center", gap: 2, fontFamily: fontes.pixel, fontWeight: 700, fontSize: 16 }}>
                  <Box component="span" aria-hidden sx={(t) => ({ width: 10, height: 10, bgcolor: t.vars!.palette.sp.status[status].base })} />
                  {NOME_DO_STATUS[status]}
                </Box>
                <Box component="span" sx={{ fontFamily: fontes.pixel, fontSize: 15, color: "text.secondary" }}>
                  {cards.length}
                </Box>
              </Box>

              {visiveis.map((j, i) => (
                <CartaoKanban
                  key={j.id}
                  jogo={j}
                  posicao={status === "quero_jogar" ? i + 1 : undefined}
                  ultimo={status === "quero_jogar" && i === cards.length - 1}
                  arrastavel
                  arrastando={arrastando?.id === j.id}
                  alvo={reordenando && sobre?.antesDe === j.id && arrastando?.id !== j.id}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData(TIPO_ARRASTE, j.id);
                    e.dataTransfer.setData("text/plain", j.titulo);
                    setArrastando(j);
                  }}
                  onDragEnd={terminar}
                  onDragOver={reordenando ? (e) => aceitar(e, status, j.id) : undefined}
                  onDrop={reordenando ? (e) => soltar(e, status, j.id) : undefined}
                  onMover={(s) => p.onMover(j, s)}
                  {...acoesDaFila(j, p)}
                />
              ))}

              {ehDestino && (
                <Box sx={(t) => ({ minHeight: 60, display: "flex", alignItems: "center", justifyContent: "center", border: `2px dashed ${t.vars!.palette.sp.status[status].tinta}`, fontSize: 13, fontWeight: 700, textAlign: "center", px: 2 })}>
                  {status === "concluido" ? "Solte aqui para zerar!" : `Soltar em ${NOME_DO_STATUS[status]}`}
                </Box>
              )}
              {cards.length > CARDS_POR_COLUNA && (
                <ButtonBase onClick={() => setExpandidas((x) => ({ ...x, [status]: !x[status] }))} sx={{ minHeight: 36, fontWeight: 700, fontSize: 13, color: "text.secondary" }}>
                  {expandidas[status] ? "Mostrar menos" : `Mostrar mais ${cards.length - CARDS_POR_COLUNA}`}
                </ButtonBase>
              )}
              {status === "quero_jogar" && (
                <Box component={Link} href="/adicionar" sx={(t) => ({ minHeight: 40, display: "flex", alignItems: "center", justifyContent: "center", border: `2px dashed ${t.vars!.palette.sp.status.quero_jogar.base}`, color: t.vars!.palette.sp.status.quero_jogar.tinta, textDecoration: "none", fontWeight: 700, fontSize: 14 })}>
                  + Adicionar à fila
                </Box>
              )}
              {!cards.length && status !== "quero_jogar" && !ehDestino && (
                <Typography sx={{ fontSize: 13, color: "text.secondary", textAlign: "center", py: 4 }}>Nenhum jogo aqui.</Typography>
              )}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

/** Celular: uma coluna por vez, escolhida nas abas; mover pelo menu ⋯. */
function Abas(p: KanbanProps) {
  const colunas = useColunas(p.jogos);
  const [aba, setAba] = useState<Status>("quero_jogar");
  const cards = colunas[aba];
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <Box role="tablist" aria-label="Colunas do Kanban" sx={{ display: "flex", gap: 2, overflowX: "auto", pb: 1, mx: -4, px: 4 }}>
        {STATUS.map((s) => {
          const ativa = s === aba;
          return (
            <ButtonBase
              key={s}
              role="tab"
              aria-selected={ativa}
              onClick={() => setAba(s)}
              sx={(t) => ({
                flexShrink: 0,
                gap: 2,
                minHeight: 40,
                px: 3,
                clipPath: cantos(3),
                bgcolor: ativa ? t.vars!.palette.sp.status[s].fundo : t.vars!.palette.sp.superficie2,
                outline: ativa ? `2px solid ${t.vars!.palette.sp.status[s].tinta}` : "none",
                outlineOffset: -2,
                fontFamily: fontes.pixel,
                fontWeight: 600,
                fontSize: 14,
              })}
            >
              <Box component="span" aria-hidden sx={(t) => ({ width: 8, height: 8, bgcolor: t.vars!.palette.sp.status[s].tinta })} />
              {NOME_DO_STATUS[s]} {colunas[s].length}
            </ButtonBase>
          );
        })}
      </Box>
      <Box role="tabpanel" aria-label={NOME_DO_STATUS[aba]} sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
        {cards.length ? (
          cards.map((j, i) => (
            <CartaoKanban
              key={j.id}
              jogo={j}
              posicao={aba === "quero_jogar" ? i + 1 : undefined}
              ultimo={aba === "quero_jogar" && i === cards.length - 1}
              onMover={(s) => p.onMover(j, s)}
              {...acoesDaFila(j, p)}
            />
          ))
        ) : (
          <Typography sx={{ color: "text.secondary", py: 6, textAlign: "center" }}>Nenhum jogo em “{NOME_DO_STATUS[aba]}”.</Typography>
        )}
      </Box>
    </Box>
  );
}

export function Kanban(p: KanbanProps) {
  const tema = useTheme();
  const desktop = useMediaQuery(tema.breakpoints.up("md"), { noSsr: true });
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <Typography sx={{ fontSize: 14, color: "text.secondary" }}>
        {desktop ? "Arraste um card para outra coluna, ou use o menu ⋯. " : "Toque em ⋯ para mover um jogo. "}
        {p.podeReordenar ? "Na fila, ▲ sobe o jogo — a ordem vira os “Próximos da fila” do Início." : "Limpe os filtros para reordenar a fila."}
      </Typography>
      {desktop ? <Colunas {...p} /> : <Abas {...p} />}
    </Box>
  );
}
