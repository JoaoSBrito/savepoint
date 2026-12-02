import { ThemeProvider } from "@mui/material/styles";
import { render } from "@testing-library/react";
import { tema } from "@savepoint/ui/tema";
import type { ReactElement } from "react";
import type { Jogo } from "@/services/jogos";

export const renderizar = (ui: ReactElement) => render(<ThemeProvider theme={tema}>{ui}</ThemeProvider>);

let n = 0;
export function umJogo(extra: Partial<Jogo> = {}): Jogo {
  n += 1;
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    catalogoId: `10000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    idExterno: n,
    titulo: `Jogo ${n}`,
    ano: 2020,
    estudio: "Estúdio",
    generos: [],
    capaUrl: null,
    duracaoMediaMin: null,
    plataformaId: "pc",
    plataformaNome: "PC",
    status: "quero_jogar",
    prioridade: null,
    posicaoFila: null,
    nota: null,
    minutosJogados: 0,
    iniciadoEm: null,
    concluidoEm: null,
    anotacoes: "",
    criadoEm: "2026-03-01T12:00:00Z",
    atualizadoEm: "2026-03-01T12:00:00Z",
    ultimaSessaoEm: null,
    revisarConclusao: false,
    ...extra,
  };
}
