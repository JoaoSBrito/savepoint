import { montarItemCatalogo, termoDeBuscaSchema, type ResultadoBusca } from "@savepoint/core";
import { NextResponse, type NextRequest } from "next/server";
import { buscarJogosIgdb, IgdbSemCredenciais } from "@/lib/igdb/cliente";
import { supabaseServidor, usuarioAtual } from "@/lib/supabase/server";

const erro = (status: number, codigo: string, mensagem: string) => NextResponse.json({ codigo, mensagem }, { status });

/** GET /api/catalogo/busca?q=hades → jogos do IGDB, marcando os que já estão na toca. */
export async function GET(req: NextRequest) {
  if (!(await usuarioAtual())) return erro(401, "sem_sessao", "Entre na sua conta para buscar jogos.");

  const termo = termoDeBuscaSchema.safeParse(req.nextUrl.searchParams.get("q") ?? "");
  if (!termo.success) return NextResponse.json({ resultados: [] });

  let encontrados;
  try {
    encontrados = await buscarJogosIgdb(termo.data);
  } catch (e) {
    if (e instanceof IgdbSemCredenciais) return erro(503, "sem_credenciais", "A busca ainda não foi configurada: faltam as credenciais do IGDB.");
    return erro(502, "igdb_fora", "A base de jogos não respondeu. Seus dados estão seguros; tente de novo em instantes.");
  }

  const itens = encontrados.map((j) => montarItemCatalogo(j));
  const naToca = new Map<number, string[]>();
  if (itens.length) {
    const supabase = await supabaseServidor();
    const { data } = await supabase.from("v_jogos").select("id_externo, plataforma_id").in("id_externo", itens.map((i) => i.id_externo));
    for (const linha of (data ?? []) as { id_externo: number; plataforma_id: string }[]) {
      naToca.set(linha.id_externo, [...(naToca.get(linha.id_externo) ?? []), linha.plataforma_id]);
    }
  }

  const resultados: ResultadoBusca[] = itens.map((i) => ({ ...i, ja_na_toca: naToca.get(i.id_externo) ?? [] }));
  return NextResponse.json({ resultados }, { headers: { "Cache-Control": "private, no-store" } });
}
