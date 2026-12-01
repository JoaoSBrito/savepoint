import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buscarJogosIgdb, IgdbIndisponivel, IgdbSemCredenciais, limparTokenEmCache, obterJogoIgdb } from "./cliente";

const fetchMock = vi.fn();
const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status });

beforeEach(() => {
  limparTokenEmCache();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("IGDB_CLIENT_ID", "cliente");
  vi.stubEnv("IGDB_CLIENT_SECRET", "segredo");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("cliente do IGDB", () => {
  it("pede o token uma vez e reaproveita nas buscas seguintes", async () => {
    fetchMock.mockResolvedValueOnce(json({ access_token: "tk", expires_in: 5000 })).mockImplementation(async () => json([{ id: 1, name: "Hades" }]));
    await buscarJogosIgdb("hades");
    await buscarJogosIgdb("celeste");
    const chamadasToken = fetchMock.mock.calls.filter(([url]) => String(url).includes("id.twitch.tv"));
    expect(chamadasToken).toHaveLength(1);
    const [url, opcoes] = fetchMock.mock.calls[1]!;
    expect(url).toBe("https://api.igdb.com/v4/games");
    expect(opcoes.headers).toMatchObject({ "Client-ID": "cliente", Authorization: "Bearer tk" });
    expect(opcoes.body).toContain('search "hades";');
    expect(opcoes.body).toContain("where version_parent = null;");
  });

  it("renova o token se ele vencer no meio do caminho", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ access_token: "velho", expires_in: 5000 }))
      .mockResolvedValueOnce(json({ message: "expired" }, 401))
      .mockResolvedValueOnce(json({ access_token: "novo", expires_in: 5000 }))
      .mockResolvedValueOnce(json([{ id: 1, name: "Hades" }]));
    expect(await buscarJogosIgdb("hades")).toHaveLength(1);
    expect(fetchMock.mock.calls[3]![1].headers.Authorization).toBe("Bearer novo");
  });

  it("descarta itens fora do formato", async () => {
    fetchMock.mockResolvedValueOnce(json({ access_token: "tk", expires_in: 5000 })).mockResolvedValueOnce(json([{ id: 1, name: "Ok" }, { id: "x" }]));
    expect(await buscarJogosIgdb("ok")).toEqual([{ id: 1, name: "Ok" }]);
  });

  it("busca a duração junto ao obter um jogo, mas segue sem ela se falhar", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ access_token: "tk", expires_in: 5000 }))
      .mockResolvedValueOnce(json([{ id: 7, name: "Celeste" }]))
      .mockResolvedValueOnce(json([{ normally: 28800 }]));
    expect(await obterJogoIgdb(7)).toEqual({ jogo: { id: 7, name: "Celeste" }, duracaoSegundos: 28800 });

    fetchMock.mockResolvedValueOnce(json([{ id: 7, name: "Celeste" }])).mockResolvedValueOnce(json({}, 500));
    expect(await obterJogoIgdb(7)).toEqual({ jogo: { id: 7, name: "Celeste" }, duracaoSegundos: null });
  });

  it("erros claros para credenciais ausentes e serviço fora do ar", async () => {
    vi.stubEnv("IGDB_CLIENT_SECRET", "");
    await expect(buscarJogosIgdb("x")).rejects.toBeInstanceOf(IgdbSemCredenciais);
    vi.stubEnv("IGDB_CLIENT_SECRET", "segredo");
    fetchMock.mockResolvedValueOnce(json({ access_token: "tk", expires_in: 5000 })).mockResolvedValueOnce(json({}, 503));
    await expect(buscarJogosIgdb("x")).rejects.toBeInstanceOf(IgdbIndisponivel);
  });
});
