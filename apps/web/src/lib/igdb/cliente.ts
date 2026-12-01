import { CAMPOS_IGDB, escaparBusca, jogoIgdbSchema, type JogoIgdb } from "@savepoint/core";

/** Faltam IGDB_CLIENT_ID / IGDB_CLIENT_SECRET no ambiente. */
export class IgdbSemCredenciais extends Error {}
/** O IGDB (ou a Twitch) não respondeu como esperado. */
export class IgdbIndisponivel extends Error {}

const URL_TOKEN = "https://id.twitch.tv/oauth2/token";
const URL_API = "https://api.igdb.com/v4";

let tokenEmCache: { valor: string; expiraEm: number } | null = null;

/** Só para testes. */
export function limparTokenEmCache() {
  tokenEmCache = null;
}

function credenciais() {
  const id = process.env.IGDB_CLIENT_ID;
  const segredo = process.env.IGDB_CLIENT_SECRET;
  if (!id || !segredo) throw new IgdbSemCredenciais("Faltam IGDB_CLIENT_ID e IGDB_CLIENT_SECRET.");
  return { id, segredo };
}

/** Token de aplicação da Twitch, guardado até 1 minuto antes de vencer. */
async function obterToken(): Promise<string> {
  if (tokenEmCache && tokenEmCache.expiraEm > Date.now()) return tokenEmCache.valor;
  const { id, segredo } = credenciais();
  const resposta = await fetch(URL_TOKEN, {
    method: "POST",
    body: new URLSearchParams({ client_id: id, client_secret: segredo, grant_type: "client_credentials" }),
    cache: "no-store",
  });
  if (!resposta.ok) throw new IgdbIndisponivel(`Twitch recusou as credenciais (${resposta.status}).`);
  const corpo = (await resposta.json()) as { access_token?: string; expires_in?: number };
  if (!corpo.access_token) throw new IgdbIndisponivel("Twitch não devolveu o token.");
  tokenEmCache = { valor: corpo.access_token, expiraEm: Date.now() + Math.max(0, (corpo.expires_in ?? 3600) - 60) * 1000 };
  return tokenEmCache.valor;
}

/** Consulta um endpoint do IGDB (linguagem “apicalypse”). Se o token vencer, tenta de novo uma vez. */
export async function consultarIgdb(endpoint: string, consulta: string, tentativa = 1): Promise<unknown> {
  const { id } = credenciais();
  const token = await obterToken();
  const resposta = await fetch(`${URL_API}/${endpoint}`, {
    method: "POST",
    headers: { "Client-ID": id, Authorization: `Bearer ${token}`, Accept: "application/json" },
    body: consulta,
    cache: "no-store",
  });
  if (resposta.status === 401 && tentativa === 1) {
    tokenEmCache = null;
    return consultarIgdb(endpoint, consulta, 2);
  }
  if (!resposta.ok) throw new IgdbIndisponivel(`IGDB respondeu ${resposta.status}.`);
  return resposta.json();
}

/** Lê uma lista do IGDB descartando itens que não seguem o formato esperado. */
function lerJogos(dados: unknown): JogoIgdb[] {
  if (!Array.isArray(dados)) return [];
  return dados.flatMap((d) => {
    const r = jogoIgdbSchema.safeParse(d);
    return r.success ? [r.data] : [];
  });
}

/** Busca por nome, só jogos “principais” (sem edições e versões). */
export async function buscarJogosIgdb(termo: string, limite = 12): Promise<JogoIgdb[]> {
  const dados = await consultarIgdb("games", `search "${escaparBusca(termo)}"; fields ${CAMPOS_IGDB}; where version_parent = null; limit ${limite};`);
  return lerJogos(dados);
}

/** Um jogo pelo id, com a duração média (história principal) quando houver. */
export async function obterJogoIgdb(id: number): Promise<{ jogo: JogoIgdb; duracaoSegundos: number | null } | null> {
  const [jogo] = lerJogos(await consultarIgdb("games", `fields ${CAMPOS_IGDB}; where id = ${Math.trunc(id)};`));
  if (!jogo) return null;
  let duracaoSegundos: number | null = null;
  try {
    const tempos = await consultarIgdb("game_time_to_beats", `fields normally; where game_id = ${jogo.id};`);
    const normal = Array.isArray(tempos) ? (tempos[0] as { normally?: unknown } | undefined)?.normally : undefined;
    duracaoSegundos = typeof normal === "number" ? normal : null;
  } catch {
    // A duração é um extra: sem ela, o jogo entra mesmo assim.
  }
  return { jogo, duracaoSegundos };
}
