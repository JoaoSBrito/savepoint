import { hojeEmSaoPaulo } from "./datas";
import { formatarMinutos } from "./tempo";
import { NOME_DO_STATUS, type Data, type Status } from "./tipos";

export interface EventoDeStatus {
  de: Status | null;
  para: Status;
  /** Momento (timestamptz). */
  em: string;
}

export interface EventoDeSessao {
  id: string;
  jogadoEm: Data;
  minutos: number;
  anotacao: string;
  criadoEm: string;
}

export interface ItemLinhaDoTempo {
  chave: string;
  /** Dia do evento (AAAA-MM-DD). */
  data: Data;
  titulo: string;
  nota: string;
  tipo: "sessao" | "status" | "inicio";
  /** Status que dá a cor do marcador. */
  status: Status;
}

/** Momento em que o evento aconteceu, no dia de São Paulo. */
const diaDe = (momento: string) => {
  const d = new Date(momento);
  return Number.isNaN(d.getTime()) ? momento.slice(0, 10) : hojeEmSaoPaulo(d);
};

/** A entrada na toca conta o que aconteceu naquele dia (a data é a real: conclusão, início ou cadastro). */
const TITULO_DA_ENTRADA: Record<Status, string> = {
  quero_jogar: "Entrou na toca",
  jogando: "Começou a jogar",
  concluido: "Zerou o jogo",
  pausado: "Entrou na toca",
  abandonado: "Entrou na toca",
};

/**
 * Junta sessões e mudanças de status numa linha do tempo, do mais recente ao mais antigo.
 * O primeiro registro (de = null) é a entrada do jogo na toca.
 */
export function montarLinhaDoTempo(historico: readonly EventoDeStatus[], sessoes: readonly EventoDeSessao[]): ItemLinhaDoTempo[] {
  const itens: (ItemLinhaDoTempo & { ordem: string })[] = [];

  for (const h of historico) {
    itens.push({
      chave: `s-${h.em}`,
      data: diaDe(h.em),
      ordem: h.em,
      tipo: h.de === null ? "inicio" : "status",
      titulo: h.de === null ? TITULO_DA_ENTRADA[h.para] : `${NOME_DO_STATUS[h.de]} → ${NOME_DO_STATUS[h.para]}`,
      nota: h.de === null && (h.para === "quero_jogar" || h.para === "pausado" || h.para === "abandonado") ? `Como “${NOME_DO_STATUS[h.para]}”.` : "",
      status: h.para,
    });
  }
  for (const s of sessoes) {
    itens.push({
      chave: `j-${s.id}`,
      data: s.jogadoEm,
      // Sessões de um dia aparecem depois das mudanças desse dia registradas antes delas.
      ordem: `${s.jogadoEm}T${s.criadoEm.slice(11) || "23:59:59"}`,
      tipo: "sessao",
      titulo: `Sessão de ${formatarMinutos(s.minutos)}`,
      nota: s.anotacao,
      status: "jogando",
    });
  }

  return itens.sort((a, b) => b.ordem.localeCompare(a.ordem)).map(({ ordem: _o, ...item }) => item);
}
