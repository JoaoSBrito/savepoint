"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import {
  contarPorStatus,
  FILTROS_VAZIOS,
  filtrarJogos,
  generosDaBiblioteca,
  NOME_DA_ORDENACAO,
  NOME_DA_PRIORIDADE,
  NOME_DO_STATUS,
  ORDENACOES,
  ordenarJogos,
  PRIORIDADES,
  STATUS,
  temFiltro,
  type FiltrosBiblioteca,
  type Ordenacao,
  type Prioridade,
  type Status,
} from "@savepoint/core";
import { BotaoPixel, ChipFiltro, ControleSegmentado, EstadoErro, EstadoVazio, IconePixel, LogoSavePoint } from "@savepoint/ui";
import { claro } from "@savepoint/ui/tokens";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DialogoZerado } from "@/componentes/DialogoZerado";
import { useJogos, useMudarStatus, useReordenarFila } from "@/hooks/useJogos";
import type { Jogo } from "@/services/jogos";
import { usePreferencias } from "@/stores/preferencias";
import { CardJogo } from "./CardJogo";
import { Kanban } from "./Kanban";
import { ParaRevisar } from "./ParaRevisar";
import { ListaJogos } from "./ListaJogos";
import { totalDeJogos } from "./textos";

const TODOS = "";

/** Select pequeno dos filtros (“Plataforma: Todas”). */
function Filtro({ rotulo, valor, onChange, opcoes, todas }: { rotulo: string; valor: string | null; onChange: (v: string | null) => void; opcoes: { valor: string; nome: string }[]; todas: string }) {
  return (
    <TextField
      select
      size="small"
      label={rotulo}
      value={valor ?? TODOS}
      onChange={(e) => onChange(e.target.value || null)}
      slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
      sx={{ minWidth: 170, flex: { xs: "1 1 150px", md: "0 0 auto" } }}
    >
      <MenuItem value={TODOS}>{todas}</MenuItem>
      {opcoes.map((o) => (
        <MenuItem key={o.valor} value={o.valor}>
          {o.nome}
        </MenuItem>
      ))}
    </TextField>
  );
}

export function TelaBiblioteca({ statusInicial, buscaInicial }: { statusInicial?: Status; buscaInicial?: string }) {
  const consulta = useJogos();
  const { mudar: mudarStatus } = useMudarStatus();
  const reordenar = useReordenarFila();
  const [zerado, setZerado] = useState<Jogo | null>(null);
  /** Mudar status; ao concluir, abre a comemoração pedindo a nota. */
  const mudar = (j: Jogo, s: Status) => {
    mudarStatus(j, s);
    if (s === "concluido") setZerado(j);
  };
  const { visaoBiblioteca, ordenacao, definirVisao, definirOrdenacao } = usePreferencias();
  const [filtros, setFiltros] = useState<FiltrosBiblioteca>({ ...FILTROS_VAZIOS, status: statusInicial ?? null, busca: buscaInicial ?? "" });
  const [mostrarFiltros, setMostrarFiltros] = useState(false);
  const jogos = useMemo(() => consulta.data ?? [], [consulta.data]);

  const contagem = useMemo(() => contarPorStatus(jogos), [jogos]);
  const plataformas = useMemo(
    () => [...new Map(jogos.map((j) => [j.plataformaId, j.plataformaNome])).entries()].map(([valor, nome]) => ({ valor, nome })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    [jogos],
  );
  const generos = useMemo(() => generosDaBiblioteca(jogos).map((g) => ({ valor: g, nome: g })), [jogos]);
  const noKanban = visaoBiblioteca === "kanban";
  // No Kanban as colunas já separam por status: o filtro de status não se aplica.
  const filtrosEfetivos = useMemo(() => (noKanban ? { ...filtros, status: null } : filtros), [filtros, noKanban]);
  const visiveis = useMemo(() => ordenarJogos(filtrarJogos(jogos, filtrosEfetivos), ordenacao), [jogos, filtrosEfetivos, ordenacao]);
  const filaCompleta = useMemo(
    () => jogos.filter((j) => j.status === "quero_jogar").sort((a, b) => (a.posicaoFila ?? Infinity) - (b.posicaoFila ?? Infinity)).map((j) => j.id),
    [jogos],
  );
  const mudarFiltro = <K extends keyof FiltrosBiblioteca>(k: K, v: FiltrosBiblioteca[K]) => setFiltros((f) => ({ ...f, [k]: v }));
  const limpar = () => setFiltros(FILTROS_VAZIOS);
  const filtrosSecundarios = [filtros.plataforma, filtros.genero, filtros.prioridade].filter(Boolean).length;

  return (
    <Box sx={{ maxWidth: 1280, mx: "auto", display: "flex", flexDirection: "column", gap: 5 }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
        <Box sx={{ display: "flex", alignItems: "baseline", gap: 3, flexWrap: "wrap" }}>
          <Typography variant="h1">Biblioteca</Typography>
          {consulta.data && <Typography sx={{ color: "text.secondary" }}>{totalDeJogos(jogos.length)}</Typography>}
        </Box>
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2.5, width: { xs: "100%", md: "auto" } }}>
          <TextField
            size="small"
            placeholder="Buscar por nome"
            value={filtros.busca}
            onChange={(e) => mudarFiltro("busca", e.target.value)}
            slotProps={{
              htmlInput: { "aria-label": "Buscar por nome" },
              input: { startAdornment: <Box component="span" sx={{ display: "flex", mr: 2, color: "text.secondary" }}><IconePixel nome="buscar" tamanho={14} /></Box> },
            }}
            sx={{ flex: { xs: "1 1 200px", md: "0 0 260px" } }}
          />
          <TextField select size="small" label="Ordenar por" value={ordenacao} onChange={(e) => definirOrdenacao(e.target.value as Ordenacao)} sx={{ display: noKanban ? "none" : undefined, minWidth: 190, flex: { xs: "1 1 160px", md: "0 0 auto" } }}>
            {ORDENACOES.map((o) => (
              <MenuItem key={o} value={o}>
                {NOME_DA_ORDENACAO[o]}
              </MenuItem>
            ))}
          </TextField>
          <ControleSegmentado
            rotulo="Modo de visualização"
            compacto
            valor={visaoBiblioteca}
            onChange={definirVisao}
            opcoes={[
              { valor: "grade", rotulo: "Grade", icone: <IconePixel nome="biblioteca" /> },
              { valor: "lista", rotulo: "Lista", icone: <IconePixel nome="lista" /> },
              { valor: "kanban", rotulo: "Kanban", icone: <IconePixel nome="kanban" /> },
            ]}
          />
        </Box>
      </Box>

      <ParaRevisar jogos={jogos} />

      <Box role="group" aria-label="Filtrar por status" sx={{ display: noKanban ? "none" : "flex", gap: 2, overflowX: "auto", pb: 1, mx: { xs: -4, sm: 0 }, px: { xs: 4, sm: 0 } }}>
        <ChipFiltro rotulo="Todos" marcado={!filtros.status} onClick={() => mudarFiltro("status", null)} contagem={jogos.length} cor="text.primary" />
        {STATUS.map((s) => (
          <ChipFiltro key={s} rotulo={NOME_DO_STATUS[s]} marcado={filtros.status === s} onClick={() => mudarFiltro("status", filtros.status === s ? null : s)} contagem={contagem[s]} cor={claro.status[s].base} />
        ))}
      </Box>

      <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <ButtonBase
          aria-expanded={mostrarFiltros}
          onClick={() => setMostrarFiltros((m) => !m)}
          sx={{ display: { xs: "inline-flex", md: "none" }, alignSelf: "flex-start", gap: 2, minHeight: 40, px: 3, border: 2, borderColor: "sp.borda", fontWeight: 700, fontSize: 14 }}
        >
          <IconePixel nome="filtros" />
          Filtros{filtrosSecundarios ? ` (${filtrosSecundarios})` : ""}
        </ButtonBase>
        <Box sx={{ display: { xs: mostrarFiltros ? "flex" : "none", md: "flex" }, flexWrap: "wrap", alignItems: "center", gap: 2.5 }}>
          <Filtro rotulo="Plataforma" todas="Todas" valor={filtros.plataforma} onChange={(v) => mudarFiltro("plataforma", v)} opcoes={plataformas} />
          <Filtro rotulo="Gênero" todas="Todos" valor={filtros.genero} onChange={(v) => mudarFiltro("genero", v)} opcoes={generos} />
          <Filtro
            rotulo="Prioridade"
            todas="Todas"
            valor={filtros.prioridade}
            onChange={(v) => mudarFiltro("prioridade", v as Prioridade | null)}
            opcoes={PRIORIDADES.map((p) => ({ valor: p, nome: NOME_DA_PRIORIDADE[p] }))}
          />
          {temFiltro(filtrosEfetivos) && (
            <ButtonBase onClick={limpar} sx={{ minHeight: 40, px: 2, fontWeight: 700, fontSize: 14, color: "sp.secundaria" }}>
              Limpar filtros
            </ButtonBase>
          )}
          {consulta.data && jogos.length > 0 && (
            <Typography role="status" sx={{ fontSize: 13, color: "text.secondary", ml: { md: "auto" } }}>
              {visiveis.length === jogos.length ? `Mostrando todos` : `Mostrando ${visiveis.length} de ${jogos.length}`}
            </Typography>
          )}
        </Box>
      </Box>

      {consulta.isPending ? (
        <Box aria-label="Carregando a biblioteca" aria-busy sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 5 }}>
          {Array.from({ length: 10 }, (_, i) => (
            <Box key={i} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Skeleton sx={{ aspectRatio: "3 / 4", height: "auto", bgcolor: "sp.superficie2" }} />
              <Skeleton sx={{ height: 14, bgcolor: "sp.superficie2" }} />
            </Box>
          ))}
        </Box>
      ) : consulta.isError ? (
        <EstadoErro mensagem={consulta.error.message} onTentarDeNovo={() => void consulta.refetch()} />
      ) : jogos.length === 0 ? (
        <EstadoVazio
          ilustracao={<LogoSavePoint tamanho={120} apagada />}
          titulo="Nenhum save por aqui ainda"
          descricao="Acenda a fogueira com o seu primeiro jogo: é só buscar pelo nome que a capa e os dados vêm sozinhos."
          acao={
            <BotaoPixel href="/adicionar" LinkComponent={Link} tamanho="grande">
              + Adicionar meu primeiro jogo
            </BotaoPixel>
          }
        />
      ) : visiveis.length === 0 ? (
        <EstadoVazio
          titulo="Nada por aqui com esses filtros"
          descricao="Tente outro nome ou limpe os filtros para ver a toca inteira."
          acao={
            <BotaoPixel variante="secundario" onClick={limpar}>
              Limpar filtros
            </BotaoPixel>
          }
        />
      ) : noKanban ? (
        <Kanban jogos={visiveis} filaCompleta={filaCompleta} podeReordenar={!temFiltro(filtrosEfetivos)} onMover={mudar} onReordenar={(ids) => reordenar.mutate(ids)} />
      ) : visaoBiblioteca === "grade" ? (
        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(auto-fill, minmax(170px, 1fr))" }, gap: { xs: 4, md: 6 } }}>
          {visiveis.map((j) => (
            <li key={j.id}>
              <CardJogo jogo={j} onMudarStatus={(s) => mudar(j, s)} />
            </li>
          ))}
        </Box>
      ) : (
        <ListaJogos jogos={visiveis} onMudarStatus={mudar} />
      )}
      <DialogoZerado jogo={zerado} onFechar={() => setZerado(null)} />
    </Box>
  );
}
