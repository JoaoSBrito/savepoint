"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { formatarData, lerDataDigitada, mascararData, PRIMEIRO_ANO, type Data } from "@savepoint/core";
import { ControleSegmentado, IconePixel } from "@savepoint/ui";
import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";

export type ModoData = "hoje" | "outra" | "nao_lembro";

export interface CampoDataProps {
  rotulo: string;
  /** null = “não lembro” (ou ainda não escolhido, quando não se permite “não lembro”). */
  valor: Data | null;
  /** Só recebe datas completas e válidas (ou null para “não lembro”). */
  onChange: (valor: Data | null) => void;
  hoje: Data;
  /** Mostra a opção “Não lembro”. Sem ela, a data é obrigatória. */
  permitirNaoLembro?: boolean;
  /** A data mínima aceita no calendário (ex.: a conclusão não pode ser antes do início). */
  minimo?: Data | null;
  erro?: string | null;
  /** Avisa quando “Outra data…” está escolhida mas a data digitada ainda não vale. */
  onPendente?: (pendente: boolean) => void;
}

/** De qual opção um valor salvo vem. */
export function modoDoValor(valor: Data | null, hoje: Data, permitirNaoLembro: boolean): ModoData | null {
  if (valor === null) return permitirNaoLembro ? "nao_lembro" : null;
  return valor === hoje ? "hoje" : "outra";
}

const textoDe = (valor: Data | null, hoje: Data) => (valor && valor !== hoje ? formatarData(valor) : "");

/** Abre o calendário do sistema (no celular, o seletor nativo). */
function abrirCalendario(input: HTMLInputElement | null) {
  if (!input) return;
  try {
    if (typeof input.showPicker === "function") input.showPicker();
    else input.focus();
  } catch {
    input.focus();
  }
}

export interface CampoDataDigitadaProps {
  /** Rótulo para leitores de tela (o campo fica com “<rótulo>: data”). */
  rotulo: string;
  valor: Data | null;
  /** Só recebe datas completas e válidas. */
  onChange: (valor: Data) => void;
  hoje: Data;
  minimo?: Data | null;
  erro?: string | null;
  /** Avisa enquanto a data digitada ainda não vale (incompleta ou impossível). */
  onPendente?: (pendente: boolean) => void;
  /** Mostra o rótulo acima do campo (quando não há um grupo em volta que já o mostre). */
  mostrarRotulo?: boolean;
}

/**
 * Campo dd/mm/aaaa (as barras entram sozinhas) com um botão que abre o calendário do sistema.
 * A data só é enviada quando está completa e válida, para não gravar o ano “0002” no meio da digitação.
 */
export function CampoDataDigitada({ rotulo, valor, onChange, hoje, minimo, erro, onPendente, mostrarRotulo = false }: CampoDataDigitadaProps) {
  const id = useId();
  const calendario = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState(() => textoDe(valor, hoje));
  const [saiu, setSaiu] = useState(false);
  const emitido = useRef(valor);

  // O valor mudou por fora: o campo acompanha.
  useEffect(() => {
    if (valor === emitido.current) return;
    emitido.current = valor;
    if (valor) setTexto(formatarData(valor));
    setSaiu(false);
  }, [valor]);

  const emitir = (v: Data) => {
    emitido.current = v;
    if (v !== valor) onChange(v);
  };

  const leitura = lerDataDigitada(texto, hoje);
  useEffect(() => onPendente?.(!leitura.ok), [leitura.ok, onPendente]);
  useEffect(() => () => onPendente?.(false), [onPendente]);

  // Incompleta só é erro depois que a pessoa sai do campo; data impossível aparece na hora.
  const mensagem = (!leitura.ok && (saiu || !leitura.incompleta) ? leitura.erro : null) ?? erro ?? null;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      {mostrarRotulo && (
        <Typography component="span" aria-hidden sx={{ fontSize: 13, fontWeight: 700, color: "text.secondary" }}>
          {rotulo}
        </Typography>
      )}
      <Box sx={{ display: "inline-flex", alignItems: "stretch", position: "relative", alignSelf: "flex-start" }}>
        <TextField
          size="small"
          value={texto}
          onChange={(e) => {
            const novo = mascararData(e.target.value);
            setTexto(novo);
            const l = lerDataDigitada(novo, hoje);
            if (l.ok) emitir(l.data);
          }}
          onBlur={() => setSaiu(true)}
          placeholder="dd/mm/aaaa"
          error={Boolean(mensagem)}
          slotProps={{
            htmlInput: {
              "aria-label": `${rotulo}: data`,
              "aria-describedby": mensagem ? `${id}-erro` : undefined,
              inputMode: "numeric",
              autoComplete: "off",
              maxLength: 10,
            },
          }}
          sx={{ width: 150 }}
        />
        <ButtonBase
          aria-label={`${rotulo}: escolher no calendário`}
          onClick={() => abrirCalendario(calendario.current)}
          sx={{ width: 44, ml: 1, border: 2, borderColor: "sp.borda", bgcolor: "sp.superficie2", color: "text.primary", "&.Mui-focusVisible": { outline: 3, outlineColor: "text.primary", outlineOffset: -3 } }}
        >
          <IconePixel nome="calendario" tamanho={18} />
        </ButtonBase>
        {/* Calendário nativo, invisível: só abre pelo botão acima. */}
        <Box
          component="input"
          ref={calendario}
          type="date"
          tabIndex={-1}
          aria-hidden
          value={leitura.ok ? leitura.data : ""}
          min={minimo ?? `${PRIMEIRO_ANO}-01-01`}
          max={hoje}
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            const v = e.target.value;
            if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number(v.slice(0, 4)) < PRIMEIRO_ANO || v > hoje) return;
            setTexto(formatarData(v));
            setSaiu(false);
            emitir(v);
          }}
          sx={{ position: "absolute", right: 0, bottom: 0, width: 44, height: 1, opacity: 0, pointerEvents: "none", border: 0, p: 0 }}
        />
      </Box>
      {mensagem && (
        <Typography id={`${id}-erro`} role="alert" sx={{ fontSize: 13, fontWeight: 700, color: "sp.erro" }}>
          {mensagem}
        </Typography>
      )}
    </Box>
  );
}

/** Data com três escolhas rápidas: Hoje · Outra data… · Não lembro. */
export function CampoData({ rotulo, valor, onChange, hoje, permitirNaoLembro = true, minimo, erro, onPendente }: CampoDataProps) {
  const id = useId();
  const [modo, setModo] = useState<ModoData | null>(() => modoDoValor(valor, hoje, permitirNaoLembro));
  const emitido = useRef(valor);

  // O valor mudou por fora (o status sugeriu uma data, Descartar): a escolha acompanha.
  useEffect(() => {
    if (valor === emitido.current) return;
    emitido.current = valor;
    setModo(modoDoValor(valor, hoje, permitirNaoLembro));
  }, [valor, hoje, permitirNaoLembro]);

  const emitir = (v: Data | null) => {
    emitido.current = v;
    if (v !== valor) onChange(v);
  };

  const escolher = (m: ModoData) => {
    setModo(m);
    if (m === "hoje") emitir(hoje);
    else if (m === "nao_lembro") emitir(null);
  };

  const opcoes = [
    { valor: "hoje" as const, rotulo: "Hoje" },
    { valor: "outra" as const, rotulo: "Outra data…" },
    ...(permitirNaoLembro ? [{ valor: "nao_lembro" as const, rotulo: "Não lembro" }] : []),
  ];

  return (
    <Box role="group" aria-labelledby={`${id}-rotulo`} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <Typography id={`${id}-rotulo`} component="span" sx={{ fontSize: 13, fontWeight: 700, color: "text.secondary" }}>
        {rotulo}
      </Typography>
      <ControleSegmentado<ModoData> rotulo={rotulo} valor={modo} onChange={escolher} opcoes={opcoes} />
      {modo === "outra" ? (
        <CampoDataDigitada rotulo={rotulo} valor={valor} onChange={emitir} hoje={hoje} minimo={minimo} erro={erro} onPendente={onPendente} />
      ) : (
        erro && (
          <Typography role="alert" sx={{ fontSize: 13, fontWeight: 700, color: "sp.erro" }}>
            {erro}
          </Typography>
        )
      )}
    </Box>
  );
}
