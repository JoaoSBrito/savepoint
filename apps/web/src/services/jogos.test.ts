import { describe, expect, it, vi } from "vitest";
import { deLinha, paraColunas } from "./jogos";

vi.mock("@/lib/supabase/client", () => ({ supabaseNavegador: vi.fn() }));

describe("mapeamento", () => {
  it("converte a linha da view para o app", () => {
    const j = deLinha({
      id: "a", catalogo_id: "b", id_externo: 17000, titulo: "Celeste", ano: 2018, estudio: "MMG", generos: ["Plataforma"], capa_url: null, duracao_media_min: 480,
      plataforma_id: "switch", plataforma_nome: "Nintendo Switch", status: "jogando", prioridade: null, posicao_fila: null, nota: null,
      minutos_jogados: 1080, iniciado_em: "2026-03-12", concluido_em: null, anotacoes: "", criado_em: "x", atualizado_em: "y", ultima_sessao_em: "2026-11-29", revisar_conclusao: true,
    });
    expect(j).toMatchObject({ revisarConclusao: true, idExterno: 17000, plataformaNome: "Nintendo Switch", minutosJogados: 1080, iniciadoEm: "2026-03-12", duracaoMediaMin: 480 });
  });

  it("converte os campos editados para as colunas do banco", () => {
    expect(paraColunas({ minutosJogados: 60, plataformaId: "pc", concluidoEm: null })).toEqual({ minutos_jogados: 60, plataforma_id: "pc", concluido_em: null });
  });
});
