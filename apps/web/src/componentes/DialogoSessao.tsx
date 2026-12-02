"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Dialog from "@mui/material/Dialog";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { ATALHOS_DA_SESSAO, diaAnterior, formatarMinutos, hojeEmSaoPaulo, novaSessaoSchema, PASSO_DA_SESSAO } from "@savepoint/core";
import { BotaoPixel, CapaJogo, cantos, CampoHoras, ChipFiltro, Coracoes, IconePixel, sombraDura } from "@savepoint/ui";
import { useState } from "react";
import { useRegistrarSessao } from "@/hooks/useSessoes";
import { CampoDataDigitada } from "./CampoData";
import type { Jogo } from "@/services/jogos";

type Quando = "hoje" | "ontem" | "outra";

function Formulario({ jogo, onFechar }: { jogo: Jogo; onFechar: () => void }) {
  const hoje = hojeEmSaoPaulo();
  const registrar = useRegistrarSessao();
  const [minutos, setMinutos] = useState(60);
  const [quando, setQuando] = useState<Quando>("hoje");
  const [outraData, setOutraData] = useState(diaAnterior(diaAnterior(hoje)));
  const [anotacao, setAnotacao] = useState("");
  const [zerou, setZerou] = useState(false);
  const [nota, setNota] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [dataPendente, setDataPendente] = useState(false);

  const jogadoEm = quando === "hoje" ? hoje : quando === "ontem" ? diaAnterior(hoje) : outraData;

  const salvar = () => {
    if (quando === "outra" && dataPendente) return setErro("Complete a data da sessão.");
    const r = novaSessaoSchema(hoje).safeParse({ jogoId: jogo.id, minutos, jogadoEm, anotacao, zerou, nota: zerou ? nota : null });
    if (!r.success) return setErro(r.error.issues[0]?.message ?? "Confira os dados da sessão.");
    setErro(null);
    registrar.mutate({ jogo, sessao: r.data }, { onSuccess: onFechar });
  };

  return (
    <Box sx={{ bgcolor: "sp.superficie", clipPath: cantos(8), p: { xs: 5, sm: 7 }, display: "flex", flexDirection: "column", gap: 5 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 3.5 }}>
        <CapaJogo titulo={jogo.titulo} url={jogo.capaUrl} largura={48} canto={3} mostrarTitulo={false} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography id="sessao-titulo" variant="h2" sx={{ fontSize: 24 }}>
            Registrar sessão
          </Typography>
          <Typography sx={{ fontSize: 14, color: "text.secondary" }}>
            {jogo.titulo} · {formatarMinutos(jogo.minutosJogados)} no total
          </Typography>
        </Box>
        <ButtonBase onClick={onFechar} aria-label="Fechar" sx={{ width: 44, height: 44, bgcolor: "sp.superficie2", color: "text.primary", flexShrink: 0 }}>
          <IconePixel nome="fechar" />
        </ButtonBase>
      </Box>

      <Box role="group" aria-labelledby="sessao-tempo" sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <Typography id="sessao-tempo" component="span" sx={{ fontSize: 13, fontWeight: 700, color: "text.secondary" }}>
          Quanto tempo você jogou?
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center" }}>
          {ATALHOS_DA_SESSAO.map((m) => (
            <ChipFiltro key={m} rotulo={`+${formatarMinutos(m)}`} marcado={m === minutos} onClick={() => setMinutos(m)} />
          ))}
          <Box sx={{ ml: { sm: "auto" } }}>
            <CampoHoras
              valor={minutos}
              onChange={setMinutos}
              rotulo="Tempo da sessão"
              passo={PASSO_DA_SESSAO}
              minimo={1}
              maximo={24 * 60}
              rotuloMenos="Menos 15 minutos"
              rotuloMais="Mais 15 minutos"
            />
          </Box>
        </Box>
      </Box>

      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
        <TextField select label="Quando" value={quando} onChange={(e) => setQuando(e.target.value as Quando)} sx={{ minWidth: 200, flex: "1 1 200px" }}>
          <MenuItem value="hoje">Hoje</MenuItem>
          <MenuItem value="ontem">Ontem</MenuItem>
          <MenuItem value="outra">Outra data…</MenuItem>
        </TextField>
        {quando === "outra" && (
          <Box sx={{ flex: "1 1 200px" }}>
            <CampoDataDigitada rotulo="Data da sessão" valor={outraData} onChange={setOutraData} hoje={hoje} onPendente={setDataPendente} mostrarRotulo />
          </Box>
        )}
      </Box>

      <TextField label="O que rolou? (opcional)" multiline minRows={3} value={anotacao} onChange={(e) => setAnotacao(e.target.value)} placeholder="Ex.: derrotei o Mestre das Almas na terceira tentativa." slotProps={{ htmlInput: { maxLength: 2000 } }} />

      <ButtonBase
        role="checkbox"
        aria-checked={zerou}
        onClick={() => setZerou((z) => !z)}
        sx={(t) => {
          const c = t.vars!.palette.sp;
          return {
            justifyContent: "flex-start",
            gap: 3,
            p: 3.5,
            border: 2,
            borderColor: zerou ? c.status.concluido.tinta : c.borda,
            bgcolor: zerou ? c.status.concluido.fundo : "transparent",
            fontWeight: 700,
            fontSize: 15,
            color: c.texto,
            "&.Mui-focusVisible": { outline: `3px solid ${c.texto}`, outlineOffset: -3 },
          };
        }}
      >
        <Box aria-hidden sx={{ width: 20, height: 20, border: 2, borderColor: "text.primary", display: "flex", alignItems: "center", justifyContent: "center", bgcolor: zerou ? "sp.sucesso" : "transparent", color: "sp.superficie" }}>
          {zerou && <IconePixel nome="check" tamanho={12} />}
        </Box>
        Zerei nesta sessão!
      </ButtonBase>

      {zerou && (
        <Box sx={{ p: 4, bgcolor: (t) => t.vars!.palette.sp.status.concluido.fundo, display: "flex", flexDirection: "column", gap: 2 }}>
          <Typography sx={{ fontFamily: "var(--fonte-pixel, monospace)", fontSize: 18, fontWeight: 700 }}>Que jornada! Que nota você dá?</Typography>
          <Coracoes valor={nota ?? 0} onChange={setNota} rotulo="Nota de 1 a 5 corações" />
        </Box>
      )}

      {erro && (
        <Typography role="alert" sx={{ color: "sp.erro", fontWeight: 700 }}>
          {erro}
        </Typography>
      )}

      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 3, flexWrap: "wrap" }}>
        <Button onClick={onFechar} sx={{ border: 2, borderColor: "sp.borda", color: "text.primary", px: 4, minHeight: 48 }}>
          Cancelar
        </Button>
        <BotaoPixel tamanho="grande" onClick={salvar} disabled={registrar.isPending}>
          {registrar.isPending ? "Salvando…" : zerou ? "Salvar e zerar" : "Salvar sessão"}
        </BotaoPixel>
      </Box>
    </Box>
  );
}

/** Modal de “Registrar sessão”. Some e volta limpo a cada abertura. */
export function DialogoSessao({ jogo, onFechar }: { jogo: Jogo | null; onFechar: () => void }) {
  return (
    <Dialog
      open={Boolean(jogo)}
      onClose={onFechar}
      aria-labelledby="sessao-titulo"
      slotProps={{
        paper: { sx: (t) => ({ bgcolor: "transparent", boxShadow: "none", borderRadius: 0, filter: sombraDura(6, t.vars!.palette.sp.sombra), m: 3, maxWidth: 560, width: "100%" }) },
        backdrop: { sx: { bgcolor: "sp.veu" } },
      }}
    >
      {jogo && <Formulario key={jogo.id} jogo={jogo} onFechar={onFechar} />}
    </Dialog>
  );
}
