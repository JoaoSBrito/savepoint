"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { desdeQuando, formatarHoras, hojeEmSaoPaulo, horaEmSaoPaulo, NOME_DA_PRIORIDADE, pausadoEsquecido, resumirInicio, saudacao } from "@savepoint/core";
import { BotaoPixel, CapaJogo, cantos, EstadoErro, fontes, IconePixel, LogoSavePoint, Painel } from "@savepoint/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { DialogoSessao } from "@/componentes/DialogoSessao";
import { useJogos, useMudarStatus } from "@/hooks/useJogos";
import { useSessoesDoAno } from "@/hooks/useSessoes";
import type { Jogo } from "@/services/jogos";
import { usePreferencias } from "@/stores/preferencias";
import { CardJogando } from "./CardJogando";

const DIAS_ATE_LEMBRAR_DE_NOVO = 7;

function Secao({ titulo, id, link, children }: { titulo: string; id: string; link?: { href: string; rotulo: string }; children: ReactNode }) {
  return (
    <Box component="section" aria-labelledby={id} sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 3 }}>
        <Typography id={id} variant="h2">
          {titulo}
        </Typography>
        {link && (
          <Box component={Link} href={link.href} sx={{ color: "sp.secundaria", fontWeight: 700, fontSize: 14 }}>
            {link.rotulo}
          </Box>
        )}
      </Box>
      {children}
    </Box>
  );
}

function Numero({ rotulo, valor, dica, cor }: { rotulo: string; valor: string; dica: string; cor: string }) {
  return (
    <Painel sx={{ p: 4.5, borderTop: 6, borderColor: cor, display: "flex", flexDirection: "column", gap: 1, height: "100%", boxSizing: "border-box" }}>
      <Typography sx={{ fontSize: 14, color: "text.secondary" }}>{rotulo}</Typography>
      <Typography sx={{ fontFamily: fontes.pixel, fontWeight: 700, fontSize: { xs: 30, md: 38 }, lineHeight: 1.1 }}>{valor}</Typography>
      <Typography sx={{ fontSize: 13, color: "text.secondary" }}>{dica}</Typography>
    </Painel>
  );
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** “Você tem 2 jogos em andamento e 6 esperando na fila.” (sem “0 jogos”). */
export function textoDoSubtitulo(jogando: number, naFila: number): string {
  const andamento = plural(jogando, "jogo em andamento", "jogos em andamento");
  if (jogando && naFila) return `Você tem ${andamento} e ${naFila} esperando na fila.`;
  if (jogando) return `Você tem ${andamento}.`;
  if (naFila) return `${plural(naFila, "jogo esperando", "jogos esperando")} na fila.`;
  return "Sua toca está vazia por enquanto.";
}

export function TelaInicio() {
  const router = useRouter();
  const hoje = hojeEmSaoPaulo();
  const ano = Number(hoje.slice(0, 4));
  const jogos = useJogos();
  const sessoes = useSessoesDoAno(ano);
  const { mudar } = useMudarStatus();
  const { lembretesDispensados, dispensarLembrete } = usePreferencias();
  const [sessaoDe, setSessaoDe] = useState<Jogo | null>(null);
  const [busca, setBusca] = useState("");

  const resumo = useMemo(() => resumirInicio(jogos.data ?? [], sessoes.data ?? [], ano), [jogos.data, sessoes.data, ano]);
  const lembrete = useMemo(() => {
    const j = pausadoEsquecido(jogos.data ?? [], hoje);
    const dispensadoEm = j && lembretesDispensados[j.id];
    if (!j || (dispensadoEm && Date.parse(hoje) - Date.parse(dispensadoEm) < DIAS_ATE_LEMBRAR_DE_NOVO * 86_400_000)) return null;
    return j;
  }, [jogos.data, hoje, lembretesDispensados]);

  if (jogos.isPending) {
    return (
      <Box aria-busy aria-label="Carregando o Início" sx={{ maxWidth: 1180, mx: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
        <Skeleton sx={{ height: 40, width: "50%", bgcolor: "sp.superficie2" }} />
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 6 }}>
          <Skeleton sx={{ height: 180, bgcolor: "sp.superficie2" }} />
          <Skeleton sx={{ height: 180, bgcolor: "sp.superficie2" }} />
        </Box>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 5 }}>
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} sx={{ height: 110, bgcolor: "sp.superficie2" }} />)}
        </Box>
      </Box>
    );
  }
  if (jogos.isError) return <Box sx={{ maxWidth: 1180, mx: "auto" }}><EstadoErro mensagem={jogos.error.message} onTentarDeNovo={() => void jogos.refetch()} /></Box>;

  const proximo = resumo.proximos[0];
  const subtitulo = textoDoSubtitulo(resumo.jogando.length, resumo.naFila);

  return (
    <Box sx={{ maxWidth: 1180, mx: "auto", display: "flex", flexDirection: "column", gap: { xs: 8, md: 10 } }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 4 }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <Typography variant="h1" sx={{ fontSize: { xs: 26, md: 32 } }}>
            {saudacao(horaEmSaoPaulo())}! {resumo.jogando.length ? "A fogueira está acesa." : "A fogueira está nas brasas."}
          </Typography>
          <Typography sx={{ color: "text.secondary" }}>{subtitulo}</Typography>
        </Box>
        <Box
          component="form"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            router.push(busca.trim() ? `/biblioteca?busca=${encodeURIComponent(busca.trim())}` : "/biblioteca");
          }}
          sx={{ width: { xs: "100%", sm: 300 } }}
        >
          <TextField
            size="small"
            fullWidth
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar na biblioteca"
            slotProps={{ htmlInput: { "aria-label": "Buscar na biblioteca" }, input: { startAdornment: <Box component="span" sx={{ display: "flex", mr: 2, color: "text.secondary" }}><IconePixel nome="buscar" tamanho={14} /></Box> } }}
          />
        </Box>
      </Box>

      <Secao titulo="Jogando agora" id="jogando-agora">
        {resumo.jogando.length ? (
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(auto-fill, minmax(420px, 1fr))" }, gap: 6 }}>
            {resumo.jogando.map((j) => (
              <CardJogando key={j.id} jogo={j} onRegistrar={() => setSessaoDe(j)} onMudarStatus={(s) => mudar(j, s)} />
            ))}
          </Box>
        ) : (
          <Painel sx={{ p: 6, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 5 }}>
            <LogoSavePoint tamanho={64} apagada />
            <Box sx={{ flex: "1 1 260px" }}>
              <Typography sx={{ fontFamily: fontes.pixel, fontWeight: 700, fontSize: 20 }}>Nenhum jogo em andamento</Typography>
              <Typography sx={{ color: "text.secondary" }}>{proximo ? `O próximo da sua fila é ${proximo.titulo}.` : "Que tal trazer um jogo para a toca?"}</Typography>
            </Box>
            {proximo ? (
              <BotaoPixel onClick={() => mudar(proximo, "jogando")}>Começar {proximo.titulo}</BotaoPixel>
            ) : (
              <BotaoPixel href="/adicionar" LinkComponent={Link}>+ Novo jogo</BotaoPixel>
            )}
          </Painel>
        )}
      </Secao>

      {lembrete && (
        <Box component="aside" aria-label="Lembrete" sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 4, px: 5, py: 4, bgcolor: "sp.destaque", clipPath: cantos(6) }}>
          <Box aria-hidden sx={{ display: "flex", color: "text.primary" }}>
            <IconePixel nome="xicara" tamanho={28} />
          </Box>
          <Typography sx={{ flex: "1 1 260px" }}>
            {lembrete.titulo} está pausado {desdeQuando(lembrete.ultimaSessaoEm && lembrete.ultimaSessaoEm > lembrete.atualizadoEm.slice(0, 10) ? lembrete.ultimaSessaoEm : lembrete.atualizadoEm, hoje)}. Sem pressa — a fogueira fica acesa pra quando você voltar.
          </Typography>
          <Box sx={{ display: "flex", gap: 2 }}>
            <Button onClick={() => dispensarLembrete(lembrete.id, hoje)} sx={{ color: "text.secondary", minHeight: 40 }}>
              Agora não
            </Button>
            <Button onClick={() => mudar(lembrete, "jogando")} sx={{ border: 2, borderColor: "sp.alerta", color: "text.primary", minHeight: 40, px: 3.5 }}>
              Voltar a jogar
            </Button>
          </Box>
        </Box>
      )}

      <Secao titulo="Próximos da fila" id="proximos" link={resumo.naFila > resumo.proximos.length ? { href: "/biblioteca?status=quero_jogar", rotulo: `Ver os ${resumo.naFila}` } : undefined}>
        {resumo.proximos.length ? (
          <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(auto-fill, minmax(160px, 1fr))" }, gap: 5 }}>
            {resumo.proximos.map((j) => (
              <li key={j.id}>
                <Painel sx={{ p: 2.5, height: "100%", boxSizing: "border-box" }}>
                  <Box component={Link} href={`/jogos/${j.id}`} sx={{ display: "flex", flexDirection: "column", gap: 2, color: "text.primary", textDecoration: "none" }}>
                    <Box sx={{ position: "relative" }}>
                      <CapaJogo titulo={j.titulo} url={j.capaUrl} />
                      <Box component="span" sx={{ position: "absolute", top: 8, left: 8, px: 1.5, bgcolor: "sp.texto", color: "sp.fundo", fontFamily: fontes.pixel, fontSize: 12, clipPath: cantos(3) }}>
                        #{j.posicaoFila}
                      </Box>
                    </Box>
                    <Box component="span" sx={{ fontFamily: fontes.pixel, fontWeight: 600, fontSize: 16, lineHeight: 1.2 }}>
                      {j.titulo}
                    </Box>
                    <Box component="span" sx={{ fontSize: 13, color: "text.secondary" }}>
                      {[j.plataformaNome, j.prioridade && `prioridade ${NOME_DA_PRIORIDADE[j.prioridade].toLowerCase()}`].filter(Boolean).join(" · ")}
                    </Box>
                  </Box>
                </Painel>
              </li>
            ))}
          </Box>
        ) : (
          <Typography sx={{ color: "text.secondary" }}>
            Sua fila está vazia.{" "}
            <Box component={Link} href="/adicionar" sx={{ color: "sp.secundaria", fontWeight: 700 }}>
              Adicionar um jogo
            </Box>
          </Typography>
        )}
      </Secao>

      <Secao titulo={`Resumo de ${ano}`} id="resumo" link={{ href: "/estatisticas", rotulo: "Ver estatísticas" }}>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))" }, gap: { xs: 4, md: 5 } }}>
          <Numero rotulo="Jogos na toca" valor={String(resumo.total)} dica={plural(resumo.plataformas, "plataforma", "plataformas")} cor="sp.secundaria" />
          <Numero rotulo={`Zerados em ${ano}`} valor={String(resumo.zeradosNoAno)} dica={resumo.ultimoZerado ? `o último foi ${resumo.ultimoZerado.titulo}` : "o primeiro está chegando"} cor="sp.status.concluido.base" />
          <Numero
            rotulo={`Horas em ${ano}`}
            valor={sessoes.isError ? "—" : formatarHoras(resumo.minutosNoAno)}
            dica={sessoes.isError ? "não deu para carregar" : `em ${plural(resumo.sessoesNoAno, "sessão registrada", "sessões registradas")}`}
            cor="sp.primaria"
          />
          <Numero rotulo="Na fila" valor={String(resumo.naFila)} dica={resumo.naFilaAlta ? `${resumo.naFilaAlta} com prioridade alta` : "sem prioridade alta"} cor="sp.status.quero_jogar.base" />
        </Box>
      </Secao>

      <DialogoSessao jogo={sessaoDe} onFechar={() => setSessaoDe(null)} />
    </Box>
  );
}
