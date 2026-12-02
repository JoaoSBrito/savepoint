import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as buscar } from "./catalogo/busca/route";
import { POST as adicionar } from "./jogos/route";

const usuarioAtual = vi.fn();
const rpc = vi.fn();
const naToca = vi.fn();
const buscarJogosIgdb = vi.fn();
const obterJogoIgdb = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  usuarioAtual: () => usuarioAtual(),
  supabaseServidor: async () => ({ rpc, from: () => ({ select: () => ({ in: naToca }) }) }),
}));
vi.mock("@/lib/igdb/cliente", async (original) => {
  const real = await original<typeof import("@/lib/igdb/cliente")>();
  return { ...real, buscarJogosIgdb: (...a: unknown[]) => buscarJogosIgdb(...a), obterJogoIgdb: (...a: unknown[]) => obterJogoIgdb(...a) };
});

const req = (url: string, corpo?: unknown) => new NextRequest(new URL(url, "http://localhost"), corpo ? { method: "POST", body: JSON.stringify(corpo) } : undefined);
const pedido = { idExterno: 113112, plataformaId: "pc", status: "quero_jogar", prioridade: "alta", iniciadoEm: null, concluidoEm: null, nota: null, minutos: 0 };

beforeEach(() => {
  [usuarioAtual, rpc, naToca, buscarJogosIgdb, obterJogoIgdb].forEach((f) => f.mockReset());
  usuarioAtual.mockResolvedValue({ id: "u", email: null });
});

describe("GET /api/catalogo/busca", () => {
  it("exige login", async () => {
    usuarioAtual.mockResolvedValue(null);
    expect((await buscar(req("/api/catalogo/busca?q=hades"))).status).toBe(401);
  });

  it("termo curto devolve lista vazia sem chamar o IGDB", async () => {
    const r = await buscar(req("/api/catalogo/busca?q=h"));
    expect(await r.json()).toEqual({ resultados: [] });
    expect(buscarJogosIgdb).not.toHaveBeenCalled();
  });

  it("marca os jogos que já estão na toca, por plataforma", async () => {
    buscarJogosIgdb.mockResolvedValue([{ id: 1, name: "Hades" }, { id: 2, name: "Hades II" }]);
    naToca.mockResolvedValue({ data: [{ id_externo: 1, plataforma_id: "switch" }] });
    const { resultados } = await (await buscar(req("/api/catalogo/busca?q=hades"))).json();
    expect(resultados.map((r: { titulo: string; ja_na_toca: string[] }) => [r.titulo, r.ja_na_toca])).toEqual([["Hades", ["switch"]], ["Hades II", []]]);
  });

  it("explica quando faltam credenciais ou o IGDB está fora", async () => {
    const { IgdbSemCredenciais, IgdbIndisponivel } = await import("@/lib/igdb/cliente");
    buscarJogosIgdb.mockRejectedValueOnce(new IgdbSemCredenciais("x"));
    let r = await buscar(req("/api/catalogo/busca?q=hades"));
    expect([r.status, (await r.json()).codigo]).toEqual([503, "sem_credenciais"]);
    buscarJogosIgdb.mockRejectedValueOnce(new IgdbIndisponivel("x"));
    r = await buscar(req("/api/catalogo/busca?q=hades"));
    expect([r.status, (await r.json()).codigo]).toEqual([502, "igdb_fora"]);
  });
});

describe("POST /api/jogos", () => {
  it("busca os dados de novo no IGDB e grava pela função do banco", async () => {
    obterJogoIgdb.mockResolvedValue({ jogo: { id: 113112, name: "Hades", cover: { image_id: "co39vc" } }, duracaoSegundos: 79200 });
    rpc.mockResolvedValue({ data: "novo-id", error: null });
    const r = await adicionar(req("/api/jogos", pedido));
    expect(r.status).toBe(201);
    expect(await r.json()).toEqual({ id: "novo-id" });
    expect(rpc).toHaveBeenCalledWith("adicionar_jogo", expect.objectContaining({
      p_plataforma_id: "pc",
      p_status: "quero_jogar",
      p_prioridade: "alta",
      p_iniciado_em: null,
      p_minutos: 0,
      p_catalogo: expect.objectContaining({ id_externo: 113112, titulo: "Hades", duracao_media_min: 1320, capa_url: expect.stringContaining("co39vc") }),
    }));
  });

  it("descarta prioridade fora da fila e horas na fila", async () => {
    obterJogoIgdb.mockResolvedValue({ jogo: { id: 1, name: "Celeste" }, duracaoSegundos: null });
    rpc.mockResolvedValue({ data: "id", error: null });
    await adicionar(req("/api/jogos", { ...pedido, status: "jogando", prioridade: "alta", iniciadoEm: "2026-11-30", minutos: 120 }));
    expect(rpc.mock.calls[0]![1]).toMatchObject({ p_prioridade: null, p_iniciado_em: "2026-11-30", p_minutos: 120 });
  });

  it("jogo zerado leva a conclusão e a nota; o início pode ficar em branco", async () => {
    obterJogoIgdb.mockResolvedValue({ jogo: { id: 1, name: "Celeste" }, duracaoSegundos: null });
    rpc.mockResolvedValue({ data: "id", error: null });
    const r = await adicionar(req("/api/jogos", { ...pedido, status: "concluido", concluidoEm: "2019-11-04", nota: 5, minutos: 600 }));
    expect(r.status).toBe(201);
    expect(rpc.mock.calls[0]![1]).toMatchObject({ p_status: "concluido", p_iniciado_em: null, p_concluido_em: "2019-11-04", p_nota: 5, p_minutos: 600 });
  });

  it("recusa zerado sem data, datas invertidas e datas no futuro", async () => {
    const zerado = { ...pedido, status: "concluido" };
    const semData = await adicionar(req("/api/jogos", zerado));
    expect(semData.status).toBe(400);
    expect((await semData.json()).mensagem).toBe("Informe quando você zerou o jogo");
    expect((await adicionar(req("/api/jogos", { ...zerado, iniciadoEm: "2020-01-10", concluidoEm: "2020-01-01" }))).status).toBe(400);
    expect((await adicionar(req("/api/jogos", { ...zerado, concluidoEm: "2999-01-01" }))).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("jogo repetido volta como conflito com a mensagem do banco", async () => {
    obterJogoIgdb.mockResolvedValue({ jogo: { id: 1, name: "Hades" }, duracaoSegundos: null });
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "Esse jogo já está na sua toca nessa plataforma" } });
    const r = await adicionar(req("/api/jogos", pedido));
    expect(r.status).toBe(409);
    expect((await r.json()).mensagem).toBe("Esse jogo já está na sua toca nessa plataforma");
  });

  it("recusa pedidos inválidos e jogos inexistentes", async () => {
    expect((await adicionar(req("/api/jogos", { ...pedido, status: "zerado" }))).status).toBe(400);
    obterJogoIgdb.mockResolvedValue(null);
    expect((await adicionar(req("/api/jogos", pedido))).status).toBe(404);
  });
});
