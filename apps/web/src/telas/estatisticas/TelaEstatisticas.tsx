"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { anosComDados, calcularEstatisticas, formatarDias, formatarHoras, hojeEmSaoPaulo, type Periodo } from "@savepoint/core";
import { BotaoPixel, cantos, ControleSegmentado, EstadoErro, EstadoVazio, fontes, LogoSavePoint, Painel } from "@savepoint/ui";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { useJogos } from "@/hooks/useJogos";
import { usePerfil } from "@/hooks/usePerfil";
import { useTodasSessoes } from "@/hooks/useSessoes";

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

function Numero({ rotulo, valor, dica, cor }: { rotulo: string; valor: string; dica: string; cor: string }) {
  return (
    <Painel sx={{ p: 4.5, borderTop: 6, borderColor: cor, display: "flex", flexDirection: "column", gap: 1, height: "100%", boxSizing: "border-box" }}>
      <Typography sx={{ fontSize: 14, color: "text.secondary" }}>{rotulo}</Typography>
      <Typography sx={{ fontFamily: fontes.pixel, fontWeight: 700, fontSize: { xs: 30, md: 40 }, lineHeight: 1.1 }}>{valor}</Typography>
      <Typography sx={{ fontSize: 13, color: "text.secondary" }}>{dica}</Typography>
    </Painel>
  );
}

function Grafico({ titulo, id, children, rodape }: { titulo: string; id: string; children: ReactNode; rodape?: string }) {
  return (
    <Painel component="section" aria-labelledby={id} sx={{ p: 5.5, display: "flex", flexDirection: "column", gap: 4, height: "100%", boxSizing: "border-box" }}>
      <Typography id={id} variant="h2" sx={{ fontSize: 20 }}>
        {titulo}
      </Typography>
      {children}
      {rodape && <Typography sx={{ fontSize: 13, color: "text.secondary", mt: "auto" }}>{rodape}</Typography>}
    </Painel>
  );
}

export function TelaEstatisticas() {
  const hoje = hojeEmSaoPaulo();
  const anoAtual = Number(hoje.slice(0, 4));
  const jogos = useJogos();
  const sessoes = useTodasSessoes();
  const perfil = usePerfil();
  const [periodo, setPeriodo] = useState<Periodo>(anoAtual);

  const anos = useMemo(() => anosComDados(jogos.data ?? [], sessoes.data ?? [], anoAtual).slice(0, 4), [jogos.data, sessoes.data, anoAtual]);
  const e = useMemo(() => calcularEstatisticas(jogos.data ?? [], sessoes.data ?? [], periodo), [jogos.data, sessoes.data, periodo]);

  if (jogos.isPending || sessoes.isPending) {
    return (
      <Box aria-busy aria-label="Carregando as estatísticas" sx={{ maxWidth: 1180, mx: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
        <Skeleton sx={{ height: 40, width: 260, bgcolor: "sp.superficie2" }} />
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 5 }}>
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} sx={{ height: 120, bgcolor: "sp.superficie2" }} />)}
        </Box>
        <Skeleton sx={{ height: 260, bgcolor: "sp.superficie2" }} />
      </Box>
    );
  }
  if (jogos.isError || sessoes.isError) {
    return (
      <Box sx={{ maxWidth: 1180, mx: "auto" }}>
        <EstadoErro mensagem="Não foi possível carregar as estatísticas." onTentarDeNovo={() => void Promise.all([jogos.refetch(), sessoes.refetch()])} />
      </Box>
    );
  }
  if (!jogos.data.length) {
    return (
      <Box sx={{ maxWidth: 1180, mx: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
        <Typography variant="h1">Estatísticas</Typography>
        <EstadoVazio
          ilustracao={<LogoSavePoint tamanho={96} apagada />}
          titulo="Seus números vão aparecer aqui"
          descricao="Adicione jogos, registre sessões e zere o primeiro: a gente começa a contar a sua história."
          acao={<BotaoPixel href="/adicionar" LinkComponent={Link}>+ Novo jogo</BotaoPixel>}
        />
      </Box>
    );
  }

  const umAno = periodo !== "sempre";
  const meta = perfil.data?.meta_anual ?? null;
  const maiorMes = Math.max(1, ...(e.porMes ?? []).map((m) => m.jogos.length));
  const maiorAno = Math.max(1, ...e.porAno.map((a) => a.total));
  const maisJogos = Math.max(1, ...e.porPlataforma.map((p) => p.jogos));
  const anoAnterior = umAno ? e.porAno.find((a) => a.ano === periodo - 1)?.total ?? 0 : 0;

  return (
    <Box sx={{ maxWidth: 1180, mx: "auto", display: "flex", flexDirection: "column", gap: { xs: 7, md: 8 } }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 4 }}>
        <Typography variant="h1">Estatísticas</Typography>
        <Box sx={{ maxWidth: "100%", overflowX: "auto" }}>
          <ControleSegmentado<string>
            rotulo="Período"
            valor={String(periodo)}
            onChange={(v) => setPeriodo(v === "sempre" ? "sempre" : Number(v))}
            opcoes={[...anos.slice().reverse().map((a) => ({ valor: String(a), rotulo: String(a) })), { valor: "sempre", rotulo: "Sempre" }]}
          />
        </Box>
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))" }, gap: { xs: 4, md: 5 } }}>
        <Numero
          rotulo={umAno ? `Zerados em ${periodo}` : "Zerados desde sempre"}
          valor={String(e.zerados.length)}
          dica={umAno && meta ? (e.zerados.length >= meta ? `meta de ${meta} batida!` : `meta pessoal: ${meta}`) : e.zerados[0] ? `o último foi ${e.zerados[0].titulo}` : "o primeiro está chegando"}
          cor="sp.status.concluido.base"
        />
        <Numero
          rotulo={umAno ? `Horas em ${periodo}` : "Horas desde sempre"}
          valor={formatarHoras(e.minutos)}
          dica={umAno ? `em ${plural(e.sessoes, "sessão registrada", "sessões registradas")}` : `em ${plural(jogos.data.length, "jogo", "jogos")}`}
          cor="sp.primaria"
        />
        <Numero rotulo="Nota média" valor={e.notaMedia === null ? "—" : `${String(e.notaMedia).replace(".", ",")} ♥`} dica={e.avaliados ? `em ${plural(e.avaliados, "jogo avaliado", "jogos avaliados")}` : "nenhum jogo avaliado"} cor="sp.secundaria" />
        <Numero rotulo="Tempo médio para zerar" valor={e.destaques.diasParaZerar === null ? "—" : formatarDias(e.destaques.diasParaZerar)} dica={e.destaques.baseDiasParaZerar ? `do começo ao fim · ${e.destaques.baseDiasParaZerar === 1 ? "1 jogo" : `${e.destaques.baseDiasParaZerar} jogos`} com as duas datas` : "precisa das duas datas"} cor="sp.status.quero_jogar.base" />
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" }, gap: 6 }}>
        {e.porMes && (
          <Grafico titulo={`Zerados por mês em ${periodo}`} id="grafico-mes" rodape="Cada bloco é um jogo zerado. Passe o mouse ou toque para ver qual.">
            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(12, minmax(0, 1fr))", gap: { xs: 1, sm: 2 }, alignItems: "end", height: 170, borderBottom: 2, borderColor: "sp.borda" }}>
              {e.porMes.map((m) => (
                <Box key={m.mes} sx={{ display: "flex", flexDirection: "column-reverse", gap: "3px", justifyContent: "flex-start", height: "100%" }}>
                  {m.jogos.map((j) => (
                    <Tooltip key={j.id} title={j.titulo} enterTouchDelay={0}>
                      <Box role="img" tabIndex={0} aria-label={`${j.titulo}, zerado em ${m.mes}`} sx={{ height: `${Math.min(28, 150 / maiorMes)}px`, bgcolor: "sp.status.concluido.base", flexShrink: 0, "&:focus-visible": { outline: 2, outlineColor: "text.primary" } }} />
                    </Tooltip>
                  ))}
                </Box>
              ))}
            </Box>
            <Box aria-hidden sx={{ display: "grid", gridTemplateColumns: "repeat(12, minmax(0, 1fr))", gap: { xs: 1, sm: 2 }, mt: -2 }}>
              {e.porMes.map((m) => (
                <Typography key={m.mes} component="span" sx={{ fontSize: { xs: 10, sm: 12 }, color: "text.secondary", textAlign: "center" }}>
                  {m.mes}
                </Typography>
              ))}
            </Box>
          </Grafico>
        )}

        <Grafico
          titulo="Concluídos por ano"
          id="grafico-ano"
          rodape={umAno && e.zerados.length > anoAnterior * 2 && anoAnterior > 0 ? `${periodo} já é o seu melhor ano: mais que o dobro de ${periodo - 1}.` : undefined}
        >
          {e.porAno.length ? (
            <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column", gap: 3 }}>
              {e.porAno.map((a) => (
                <Box component="li" key={a.ano} sx={{ display: "flex", alignItems: "center", gap: 3 }}>
                  <Box component="span" sx={{ width: 44, fontFamily: fontes.pixel, fontWeight: 600 }}>{a.ano}</Box>
                  <Box sx={{ flex: 1, height: 24, bgcolor: "sp.superficie2" }}>
                    <Box sx={{ height: "100%", width: `${(a.total / maiorAno) * 100}%`, bgcolor: a.ano === periodo ? "sp.primaria" : "sp.status.concluido.base" }} />
                  </Box>
                  <Box component="span" sx={{ width: 76, textAlign: "right", fontFamily: fontes.pixel }}>{plural(a.total, "jogo", "jogos")}</Box>
                </Box>
              ))}
            </Box>
          ) : (
            <Typography sx={{ color: "text.secondary" }}>Nenhum jogo zerado ainda. O primeiro vai aparecer aqui.</Typography>
          )}
        </Grafico>

        <Grafico titulo="Distribuição por status" id="grafico-status" rodape="A biblioteca inteira, hoje.">
          <Box aria-hidden sx={{ display: "flex", height: 30, gap: "3px" }}>
            {e.porStatus.filter((s) => s.total).map((s) => (
              <Box key={s.status} sx={(t) => ({ flex: s.total, bgcolor: t.vars!.palette.sp.status[s.status].base })} />
            ))}
          </Box>
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" }, gap: "10px 20px" }}>
            {e.porStatus.map((s) => (
              <Box component="li" key={s.status} sx={{ display: "flex", alignItems: "center", gap: 2.5, fontSize: 14 }}>
                <Box component="span" aria-hidden sx={(t) => ({ width: 12, height: 12, flexShrink: 0, bgcolor: t.vars!.palette.sp.status[s.status].base })} />
                <Box component="span" sx={{ flex: 1, fontWeight: 600 }}>{s.nome}</Box>
                <Box component="span" sx={{ fontFamily: fontes.pixel }}>{s.total} · {Math.round(s.fracao * 100)}%</Box>
              </Box>
            ))}
          </Box>
        </Grafico>

        <Grafico titulo="Por plataforma" id="grafico-plataforma" rodape="A biblioteca inteira, hoje.">
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column", gap: 3.5 }}>
            {e.porPlataforma.map((p) => (
              <Box component="li" key={p.id} sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", fontSize: 14, gap: 2 }}>
                  <strong>{p.nome}</strong>
                  <Box component="span" sx={{ color: "text.secondary" }}>{plural(p.jogos, "jogo", "jogos")} · {formatarHoras(p.minutos)}</Box>
                </Box>
                <Box aria-hidden sx={{ height: 12, bgcolor: "sp.superficie2" }}>
                  <Box sx={{ height: "100%", width: `${(p.jogos / maisJogos) * 100}%`, bgcolor: "sp.secundaria" }} />
                </Box>
              </Box>
            ))}
          </Box>
        </Grafico>
      </Box>

      <Box component="section" aria-label="Destaques" sx={{ display: "flex", flexWrap: "wrap", gap: { xs: 5, md: 8 }, px: 6, py: 5, bgcolor: "sp.destaque", clipPath: cantos(6) }}>
        {[
          { rotulo: umAno ? "Jogo mais longo do ano" : "Jogo mais longo", valor: e.destaques.maisLongo ? `${e.destaques.maisLongo.titulo} · ${formatarHoras(e.destaques.maisLongo.minutosJogados)}` : "—" },
          { rotulo: "Gênero favorito", valor: e.destaques.generoFavorito ? `${e.destaques.generoFavorito.nome} · ${plural(e.destaques.generoFavorito.total, "jogo", "jogos")}` : "—" },
          { rotulo: "Mais bem avaliado", valor: e.destaques.melhorAvaliado ? `${e.destaques.melhorAvaliado.titulo} · ${"♥".repeat(e.destaques.melhorAvaliado.nota ?? 0)}` : "—" },
        ].map((d) => (
          <Box key={d.rotulo} sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
            <Typography sx={{ fontSize: 13, color: "text.secondary" }}>{d.rotulo}</Typography>
            <Typography sx={{ fontWeight: 700 }}>{d.valor}</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
