"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { hojeEmSaoPaulo, NOME_DA_PRIORIDADE, PRIORIDADES, type Prioridade, type ResultadoBusca, type Status } from "@savepoint/core";
import { BotaoPixel, CapaJogo, ChipFiltro, CampoHoras, ControleSegmentado, Coracoes, EstadoErro, IconePixel, Painel } from "@savepoint/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { BotoesStatus } from "@/componentes/BotoesStatus";
import { CampoData } from "@/componentes/CampoData";
import { useAdicionarJogo, useBuscaCatalogo, useMinhasPlataformas } from "@/hooks/useCatalogo";
import { usePlataformas } from "@/hooks/useJogos";
import { ErroDeDados, mensagemDoErro } from "@/lib/erros";
import { useAvisos } from "@/stores/avisos";
import { Procurando, Resultados } from "./Resultados";

function Rotulo({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <Typography id={id} component="span" sx={{ fontSize: 13, fontWeight: 700, color: "text.secondary" }}>
      {children}
    </Typography>
  );
}

/** Plataformas para escolher: as do jogo, com as que a pessoa tem primeiro. */
export function opcoesDePlataforma(doJogo: readonly string[], todas: readonly string[], minhas: readonly string[]): string[] {
  const base = doJogo.length ? doJogo.filter((p) => todas.includes(p)) : [...todas];
  const lista = base.length ? base : [...todas];
  return [...lista.filter((p) => minhas.includes(p)), ...lista.filter((p) => !minhas.includes(p))];
}

function Busca({ texto, setTexto, onEscolher, nomeDaPlataforma }: { texto: string; setTexto: (t: string) => void; onEscolher: (r: ResultadoBusca) => void; nomeDaPlataforma: (id: string) => string }) {
  const busca = useBuscaCatalogo(texto);
  const curto = texto.trim().length > 0 && !busca.valido && !busca.digitando;
  const erro = busca.error instanceof ErroDeDados ? busca.error : null;

  let conteudo: ReactNode;
  if (!texto.trim()) {
    conteudo = <Typography sx={{ color: "text.secondary" }}>Comece a digitar para buscar.</Typography>;
  } else if (curto) {
    conteudo = <Typography sx={{ color: "text.secondary" }}>Digite pelo menos 2 letras.</Typography>;
  } else if (busca.digitando || busca.isFetching) {
    conteudo = <Procurando />;
  } else if (busca.isError) {
    conteudo =
      erro?.codigo === "sem_credenciais" ? (
        <Box role="alert" sx={{ p: 4, bgcolor: "sp.destaque", display: "flex", flexDirection: "column", gap: 1.5 }}>
          <Typography sx={{ fontWeight: 700 }}>A busca ainda não foi configurada</Typography>
          <Typography sx={{ fontSize: 14, color: "text.secondary", lineHeight: 1.5 }}>
            Faltam as credenciais do IGDB no servidor (IGDB_CLIENT_ID e IGDB_CLIENT_SECRET). O passo a passo está no README, em “Busca de jogos (IGDB)”.
          </Typography>
        </Box>
      ) : (
        <EstadoErro mensagem={mensagemDoErro(busca.error, "A busca não funcionou agora.")} onTentarDeNovo={() => void busca.refetch()} />
      );
  } else if (busca.data && busca.data.length === 0) {
    conteudo = (
      <Box sx={{ p: 4, bgcolor: "sp.superficie2" }}>
        <Typography>
          Nenhum jogo com “{busca.termo}”. Confira a grafia ou tente o nome em inglês.
        </Typography>
      </Box>
    );
  } else if (busca.data) {
    conteudo = (
      <>
        <Rotulo>{busca.data.length === 1 ? "1 resultado na base de jogos" : `${busca.data.length} resultados na base de jogos`}</Rotulo>
        <Resultados resultados={busca.data} nomeDaPlataforma={nomeDaPlataforma} onEscolher={onEscolher} />
      </>
    );
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <TextField
        autoFocus
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Digite o nome do jogo…"
        slotProps={{
          htmlInput: { "aria-label": "Nome do jogo", autoComplete: "off", maxLength: 80 },
          input: { startAdornment: <Box component="span" sx={{ display: "flex", mr: 3 }}><IconePixel nome="buscar" tamanho={18} /></Box>, sx: { fontSize: 17, minHeight: 52 } },
        }}
        fullWidth
      />
      <Box aria-live="polite" sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
        {conteudo}
      </Box>
      <Typography sx={{ fontSize: 12, color: "text.secondary" }}>Capa, gênero, ano e plataformas vêm automaticamente da base de jogos (IGDB).</Typography>
    </Box>
  );
}

/** Data de início sugerida ao escolher o status: “Jogando” costuma ter começado hoje; o resto é passado. */
export const inicioPadrao = (status: Status, hoje: string) => (status === "jogando" ? hoje : null);

function Escolhas({ jogo, nomeDaPlataforma, onTrocar, onAdicionarOutro }: { jogo: ResultadoBusca; nomeDaPlataforma: (id: string) => string; onTrocar: () => void; onAdicionarOutro: () => void }) {
  const router = useRouter();
  const hoje = hojeEmSaoPaulo();
  const mostrarAviso = useAvisos((s) => s.mostrar);
  const plataformas = usePlataformas();
  const minhas = useMinhasPlataformas();
  const adicionar = useAdicionarJogo();

  const opcoes = useMemo(
    () => opcoesDePlataforma(jogo.plataformas, (plataformas.data ?? []).map((p) => p.id), minhas.data ?? []).filter((p) => !jogo.ja_na_toca.includes(p)),
    [jogo, plataformas.data, minhas.data],
  );
  const [status, setStatusBruto] = useState<Status>("quero_jogar");
  const [plataforma, setPlataforma] = useState<string | null>(null);
  const [prioridade, setPrioridade] = useState<Prioridade>("media");
  const [inicio, setInicio] = useState<string | null>(null);
  const [conclusao, setConclusao] = useState<string | null>(null);
  const [nota, setNota] = useState<number | null>(null);
  const [minutos, setMinutos] = useState(0);
  const [tentou, setTentou] = useState(false);
  const [inicioPendente, setInicioPendente] = useState(false);
  const [conclusaoPendente, setConclusaoPendente] = useState(false);
  const plataformaEscolhida = plataforma ?? opcoes[0] ?? null;

  const setStatus = (s: Status) => {
    setStatusBruto(s);
    setInicio(inicioPadrao(s, hoje));
    setConclusao(null);
    setTentou(false);
  };

  const zerado = status === "concluido";
  const faltaConclusao = zerado && !conclusao;
  const invertida = zerado && Boolean(inicio && conclusao && conclusao < inicio);
  const erroConclusao = invertida ? "A data em que você zerou está antes da data em que começou." : tentou && faltaConclusao && !conclusaoPendente ? "Escolha quando você zerou." : null;
  const dataPendente = status !== "quero_jogar" && (inicioPendente || (zerado && conclusaoPendente));

  const salvar = (depois: "detalhes" | "outro") => {
    if (!plataformaEscolhida) return;
    if (faltaConclusao || invertida || dataPendente) return setTentou(true);
    adicionar.mutate(
      {
        idExterno: jogo.id_externo,
        plataformaId: plataformaEscolhida,
        status,
        prioridade: status === "quero_jogar" ? prioridade : null,
        iniciadoEm: status === "quero_jogar" ? null : inicio,
        concluidoEm: zerado ? conclusao : null,
        nota: zerado ? nota : null,
        minutos: status === "quero_jogar" ? 0 : minutos,
      },
      {
        onSuccess: (id) => {
          mostrarAviso({ tipo: "sucesso", mensagem: `${jogo.titulo} entrou na toca.` });
          if (depois === "outro") onAdicionarOutro();
          else router.push(`/jogos/${id}`);
        },
      },
    );
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 4, p: 3, bgcolor: "background.default" }}>
        <CapaJogo titulo={jogo.titulo} url={jogo.capa_url} largura={64} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h2" component="p" sx={{ fontSize: 22 }}>
            {jogo.titulo}
          </Typography>
          <Typography sx={{ fontSize: 13, color: "text.secondary" }}>{[jogo.ano, jogo.estudio, jogo.generos.join(", ")].filter(Boolean).join(" · ")}</Typography>
        </Box>
        <Button onClick={onTrocar} sx={{ border: 2, borderColor: "sp.borda", color: "text.primary", px: 3, minHeight: 40 }}>
          Trocar
        </Button>
      </Box>

      <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <Rotulo id="rotulo-status-novo">Status</Rotulo>
        <BotoesStatus rotuloId="rotulo-status-novo" status={status} onEscolher={setStatus} />
      </Box>

      <Box role="group" aria-labelledby="rotulo-plataforma" sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <Rotulo id="rotulo-plataforma">{status === "quero_jogar" ? "Onde você vai jogar" : "Onde você joga (ou jogou)"}</Rotulo>
        {opcoes.length ? (
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
            {opcoes.map((p) => (
              <ChipFiltro key={p} rotulo={nomeDaPlataforma(p)} marcado={p === plataformaEscolhida} onClick={() => setPlataforma(p)} />
            ))}
          </Box>
        ) : (
          <Typography sx={{ color: "text.secondary" }}>{plataformas.isPending ? "Carregando plataformas…" : "Esse jogo já está na toca em todas as plataformas dele."}</Typography>
        )}
      </Box>

      {status === "quero_jogar" && (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <Rotulo>Prioridade na fila</Rotulo>
          <ControleSegmentado<Prioridade> rotulo="Prioridade na fila" valor={prioridade} onChange={setPrioridade} opcoes={PRIORIDADES.map((p) => ({ valor: p, rotulo: NOME_DA_PRIORIDADE[p] }))} />
        </Box>
      )}

      {status !== "quero_jogar" && (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 5 }}>
          <CampoData key={`inicio-${status}`} rotulo="Comecei em" valor={inicio} onChange={setInicio} hoje={hoje} onPendente={setInicioPendente} />
          {zerado && <CampoData key="conclusao" rotulo="Zerei em" valor={conclusao} onChange={setConclusao} hoje={hoje} permitirNaoLembro={false} minimo={inicio} erro={erroConclusao} onPendente={setConclusaoPendente} />}
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 7, alignItems: "flex-end" }}>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
              <Rotulo>{zerado ? "Horas jogadas" : "Horas até agora"}</Rotulo>
              <CampoHoras valor={minutos} onChange={setMinutos} rotulo={zerado ? "Horas jogadas" : "Horas até agora"} passo={60} rotuloMenos="Menos 1 hora" rotuloMais="Mais 1 hora" />
            </Box>
            {zerado && (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                <Rotulo>Nota pessoal (opcional)</Rotulo>
                <Coracoes valor={nota ?? 0} onChange={setNota} />
              </Box>
            )}
          </Box>
        </Box>
      )}

      {adicionar.isError && (
        <Typography role="alert" sx={{ color: "sp.erro", fontWeight: 700 }}>
          {mensagemDoErro(adicionar.error, "Não foi possível adicionar o jogo.")}
        </Typography>
      )}

      <Box sx={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 3, pt: 4, borderTop: 2, borderColor: "sp.borda", borderTopStyle: "dashed", flexWrap: "wrap" }}>
        <Button onClick={onTrocar} sx={{ border: 2, borderColor: "sp.borda", color: "text.primary", px: 4, minHeight: 48, mr: { sm: "auto" } }}>
          Voltar
        </Button>
        <BotaoPixel variante="secundario" tamanho="grande" onClick={() => salvar("outro")} disabled={!plataformaEscolhida || adicionar.isPending}>
          Salvar e adicionar outro
        </BotaoPixel>
        <BotaoPixel tamanho="grande" onClick={() => salvar("detalhes")} disabled={!plataformaEscolhida || adicionar.isPending}>
          {adicionar.isPending ? "Salvando…" : "Salvar na toca"}
        </BotaoPixel>
      </Box>
    </Box>
  );
}

export function TelaAdicionarJogo() {
  const [escolhido, setEscolhido] = useState<ResultadoBusca | null>(null);
  // Fica aqui (e não na busca) para o texto continuar lá ao tocar em “Trocar”.
  const [texto, setTexto] = useState("");
  const plataformas = usePlataformas();
  const nomeDaPlataforma = (id: string) => plataformas.data?.find((p) => p.id === id)?.nome ?? id;

  return (
    <Box sx={{ maxWidth: 720, mx: "auto" }}>
      <Painel canto={8} sx={{ p: { xs: 5, sm: 7 }, display: "flex", flexDirection: "column", gap: 6 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 3 }}>
          <Box>
            <Typography sx={{ fontSize: 13, fontWeight: 700, color: "sp.secundaria" }}>Passo {escolhido ? 2 : 1} de 2</Typography>
            <Typography variant="h1" sx={{ fontSize: { xs: 26, md: 30 } }}>
              {escolhido ? "Quase lá!" : "Novo jogo na toca"}
            </Typography>
          </Box>
          <Box component={Link} href="/biblioteca" aria-label="Fechar" sx={{ width: 44, height: 44, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", bgcolor: "sp.superficie2", color: "text.primary" }}>
            <IconePixel nome="fechar" />
          </Box>
        </Box>
        {escolhido ? (
          <Escolhas
            key={escolhido.id_externo}
            jogo={escolhido}
            nomeDaPlataforma={nomeDaPlataforma}
            onTrocar={() => setEscolhido(null)}
            onAdicionarOutro={() => {
              setEscolhido(null);
              setTexto("");
            }}
          />
        ) : (
          <Busca texto={texto} setTexto={setTexto} onEscolher={setEscolhido} nomeDaPlataforma={nomeDaPlataforma} />
        )}
      </Painel>
    </Box>
  );
}
