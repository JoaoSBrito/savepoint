"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { formatarMinutos, hojeEmSaoPaulo, NOME_DA_PRIORIDADE, PRIORIDADES, type Prioridade } from "@savepoint/core";
import { BotaoPixel, cantos, CapaJogo, ContadorNumerico, ControleSegmentado, Coracoes, EstadoErro, EstadoVazio, IconePixel, LogoSavePoint, Painel, fontes } from "@savepoint/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BotoesStatus } from "@/componentes/BotoesStatus";
import { CampoData } from "@/componentes/CampoData";
import { DialogoSessao } from "@/componentes/DialogoSessao";
import { useAtualizarJogo, useJogo, useMudarStatus, usePlataformas, useRemoverJogo } from "@/hooks/useJogos";
import type { CamposEditaveis, Jogo } from "@/services/jogos";
import { DialogoRemover } from "./DialogoRemover";
import { LinhaDoTempo } from "./LinhaDoTempo";

const ESPERA_ANOTACOES_MS = 800;

function Rotulo({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <Typography id={id} component="span" sx={{ fontSize: 13, fontWeight: 700, color: "text.secondary" }}>
      {children}
    </Typography>
  );
}

function Voltar() {
  return (
    <Box component={Link} href="/biblioteca" sx={{ display: "inline-flex", alignItems: "center", gap: 2, alignSelf: "flex-start", color: "sp.secundaria", fontWeight: 700, fontSize: 14, textDecoration: "none", minHeight: 32 }}>
      <IconePixel nome="voltar" tamanho={14} />
      Biblioteca
    </Box>
  );
}

/** Anotações com salvamento automático (espera a pessoa parar de digitar). */
function Anotacoes({ jogo, salvar }: { jogo: Jogo; salvar: (campos: Partial<CamposEditaveis>) => void }) {
  const [texto, setTexto] = useState(jogo.anotacoes);
  const [estado, setEstado] = useState<"salvo" | "digitando">("salvo");
  const ultimoSalvo = useRef(jogo.anotacoes);

  useEffect(() => {
    if (texto === ultimoSalvo.current) return;
    setEstado("digitando");
    const t = setTimeout(() => {
      ultimoSalvo.current = texto;
      salvar({ anotacoes: texto });
      setEstado("salvo");
    }, ESPERA_ANOTACOES_MS);
    return () => clearTimeout(t);
  }, [texto, salvar]);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      <TextField
        label="Anotações"
        multiline
        minRows={4}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Onde você parou, o que falta, dicas para lembrar…"
        fullWidth
      />
      <Typography role="status" sx={{ fontSize: 12, color: "text.secondary" }}>
        {estado === "digitando" ? "Salvando…" : "Tudo é salvo automaticamente."}
      </Typography>
    </Box>
  );
}

/** Aviso dos jogos cadastrados como Concluído antes do “Não lembro”: a conclusão pode ser o dia do cadastro. */
function RevisarConclusao({ onConfirmar }: { onConfirmar: () => void }) {
  return (
    <Box role="status" sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 3, p: 4, bgcolor: (t) => t.vars!.palette.sp.status.pausado.fundo, clipPath: cantos(6) }}>
      <Box sx={{ flex: "1 1 260px", display: "flex", flexDirection: "column", gap: 0.5 }}>
        <Box component="strong">Confira quando você zerou</Box>
        <Typography sx={{ fontSize: 14 }}>Essa data foi preenchida com o dia em que o jogo entrou na toca. Se não for o dia certo, escolha outra data abaixo.</Typography>
      </Box>
      <Button onClick={onConfirmar} sx={{ border: 2, borderColor: "sp.borda", color: "text.primary", px: 4, minHeight: 40 }}>
        A data está certa
      </Button>
    </Box>
  );
}

function Conteudo({ jogo }: { jogo: Jogo }) {
  const router = useRouter();
  const { mudar } = useMudarStatus();
  const atualizar = useAtualizarJogo();
  const remover = useRemoverJogo();
  const plataformas = usePlataformas();
  const [confirmarRemocao, setConfirmarRemocao] = useState(false);
  const [registrando, setRegistrando] = useState(false);
  const { mutate } = atualizar;
  const salvar = useCallback((campos: Partial<CamposEditaveis>) => mutate({ id: jogo.id, campos }), [mutate, jogo.id]);

  const hoje = hojeEmSaoPaulo();
  const zerado = jogo.status === "concluido";
  const dataInvertida = Boolean(jogo.iniciadoEm && jogo.concluidoEm && jogo.concluidoEm < jogo.iniciadoEm);
  const opcoesPlataforma = plataformas.data ?? [{ id: jogo.plataformaId, nome: jogo.plataformaNome }];
  const duracao = jogo.duracaoMediaMin ? `~${Math.round(jogo.duracaoMediaMin / 60)} h (história)` : "—";

  return (
    <Box sx={{ maxWidth: 1120, mx: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 3, flexWrap: "wrap" }}>
        <Voltar />
        <Button onClick={() => setConfirmarRemocao(true)} sx={{ border: 2, borderColor: "sp.borda", color: "sp.erro", px: 4, minHeight: 40 }}>
          Remover
        </Button>
      </Box>

      <Box sx={{ display: "flex", flexWrap: "wrap", gap: { xs: 6, md: 10 }, alignItems: "flex-start" }}>
        <Box sx={{ flex: { xs: "1 1 100%", sm: "0 1 280px" }, display: "flex", flexDirection: { xs: "row", sm: "column" }, gap: 5, alignItems: { xs: "flex-start", sm: "stretch" } }}>
          <Box sx={{ width: { xs: 120, sm: "100%" }, flexShrink: 0 }}>
            <Painel sx={{ p: 2.5 }}>
              <CapaJogo titulo={jogo.titulo} url={jogo.capaUrl} />
            </Painel>
          </Box>
          <Box component="dl" sx={{ m: 0, display: "grid", gridTemplateColumns: "auto 1fr", gap: "8px 14px", alignItems: "center", fontSize: 14, flex: 1, minWidth: 0 }}>
            <Box component="dt" sx={{ fontWeight: 700, color: "text.secondary" }}>
              <span id="rotulo-plataforma">Plataforma</span>
            </Box>
            <Box component="dd" sx={{ m: 0 }}>
              <TextField
                select
                size="small"
                value={jogo.plataformaId}
                onChange={(e) => salvar({ plataformaId: e.target.value })}
                slotProps={{ select: { SelectDisplayProps: { "aria-labelledby": "rotulo-plataforma" } } }}
                fullWidth
              >
                {opcoesPlataforma.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.nome}
                  </MenuItem>
                ))}
              </TextField>
            </Box>
            <Box component="dt" sx={{ fontWeight: 700, color: "text.secondary" }}>Gênero</Box>
            <Box component="dd" sx={{ m: 0, fontWeight: 600 }}>{jogo.generos.join(" · ") || "—"}</Box>
            <Box component="dt" sx={{ fontWeight: 700, color: "text.secondary" }}>Lançamento</Box>
            <Box component="dd" sx={{ m: 0, fontWeight: 600 }}>{[jogo.ano, jogo.estudio].filter(Boolean).join(" · ") || "—"}</Box>
            <Box component="dt" sx={{ fontWeight: 700, color: "text.secondary" }}>Duração média</Box>
            <Box component="dd" sx={{ m: 0, fontWeight: 600 }}>{duracao}</Box>
          </Box>
        </Box>

        <Box sx={{ flex: "1 1 460px", minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
          <Typography variant="h1" sx={{ fontSize: { xs: 30, md: 44 }, lineHeight: 1.05 }}>
            {jogo.titulo}
          </Typography>

          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <Rotulo id="rotulo-status">Status — um clique para mudar</Rotulo>
            <BotoesStatus rotuloId="rotulo-status" status={jogo.status} onEscolher={(s) => mudar(jogo, s)} />
          </Box>

          {jogo.status === "concluido" && jogo.nota === null && (
            <Box role="status" sx={{ display: "flex", alignItems: "center", gap: 4, p: 4, bgcolor: (t) => t.vars!.palette.sp.status.concluido.fundo, clipPath: cantos(6) }}>
              <Box sx={{ color: "sp.primaria", display: "flex" }}>
                <IconePixel nome="coracao" tamanho={32} />
              </Box>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
                <Box component="strong" sx={{ fontFamily: fontes.pixel, fontSize: 20 }}>
                  Jogo zerado!
                </Box>
                <span>{jogo.titulo} agora descansa na sua estante de troféus. Que tal dar sua nota?</span>
              </Box>
            </Box>
          )}

          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
              <Rotulo>Nota pessoal</Rotulo>
              <Coracoes valor={jogo.nota ?? 0} onChange={(nota) => salvar({ nota })} />
            </Box>
            {jogo.status === "quero_jogar" && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
              <Rotulo>Prioridade na fila</Rotulo>
              <ControleSegmentado<Prioridade>
                rotulo="Prioridade na fila"
                valor={jogo.prioridade}
                onChange={(prioridade) => salvar({ prioridade })}
                opcoes={PRIORIDADES.map((p) => ({ valor: p, rotulo: NOME_DA_PRIORIDADE[p] }))}
              />
            </Box>
            )}
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
              <Rotulo>Horas jogadas</Rotulo>
              <ContadorNumerico
                valor={jogo.minutosJogados}
                onChange={(minutosJogados) => salvar({ minutosJogados })}
                passo={60}
                formatar={formatarMinutos}
                rotuloMenos="Menos 1 hora"
                rotuloMais="Mais 1 hora"
              />
            </Box>
          </Box>

          {jogo.status !== "quero_jogar" || jogo.iniciadoEm || jogo.concluidoEm ? (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 5 }}>
              <CampoData rotulo="Comecei em" valor={jogo.iniciadoEm} onChange={(iniciadoEm) => salvar({ iniciadoEm })} hoje={hoje} />
              {(zerado || jogo.concluidoEm) && (
                <>
                  {jogo.revisarConclusao && zerado && <RevisarConclusao onConfirmar={() => salvar({ revisarConclusao: false })} />}
                  <CampoData
                    rotulo="Zerei em"
                    valor={jogo.concluidoEm}
                    onChange={(concluidoEm) => salvar({ concluidoEm })}
                    hoje={hoje}
                    permitirNaoLembro={!zerado}
                    minimo={jogo.iniciadoEm}
                    erro={dataInvertida ? "A data em que você zerou está antes da data em que começou. Confira as duas." : null}
                  />
                </>
              )}
            </Box>
          ) : null}

          <Anotacoes key={jogo.id} jogo={jogo} salvar={salvar} />
          <LinhaDoTempo jogoId={jogo.id} onRegistrar={() => setRegistrando(true)} />
        </Box>
      </Box>

      <DialogoSessao jogo={registrando ? jogo : null} onFechar={() => setRegistrando(false)} />
      <DialogoRemover
        titulo={jogo.titulo}
        aberto={confirmarRemocao}
        removendo={remover.isPending}
        onFechar={() => setConfirmarRemocao(false)}
        onConfirmar={() =>
          remover.mutate(jogo, {
            onSuccess: () => {
              setConfirmarRemocao(false);
              router.push("/biblioteca");
            },
          })
        }
      />
    </Box>
  );
}

export function TelaDetalhesJogo({ jogoId }: { jogoId: string }) {
  const { data: jogo, isPending, isError, error, refetch } = useJogo(jogoId);

  if (isPending) {
    return (
      <Box aria-busy aria-label="Carregando o jogo" sx={{ maxWidth: 1120, mx: "auto", display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Skeleton sx={{ width: 280, aspectRatio: "3 / 4", height: "auto", bgcolor: "sp.superficie2" }} />
        <Box sx={{ flex: "1 1 400px", display: "flex", flexDirection: "column", gap: 4 }}>
          <Skeleton sx={{ height: 44, width: "60%", bgcolor: "sp.superficie2" }} />
          <Skeleton sx={{ height: 42, bgcolor: "sp.superficie2" }} />
          <Skeleton sx={{ height: 120, bgcolor: "sp.superficie2" }} />
        </Box>
      </Box>
    );
  }
  if (isError) {
    return (
      <Box sx={{ maxWidth: 1120, mx: "auto", display: "flex", flexDirection: "column", gap: 5 }}>
        <Voltar />
        <EstadoErro mensagem={error.message} onTentarDeNovo={() => void refetch()} />
      </Box>
    );
  }
  if (!jogo) {
    return (
      <EstadoVazio
        ilustracao={<LogoSavePoint tamanho={96} apagada />}
        titulo="Esse jogo não está na sua toca"
        descricao="Ele pode ter sido removido, ou o link está incompleto."
        acao={
          <BotaoPixel href="/biblioteca" LinkComponent={Link}>
            Ir para a biblioteca
          </BotaoPixel>
        }
      />
    );
  }
  return <Conteudo jogo={jogo} />;
}
