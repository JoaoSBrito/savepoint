import { montarItemCatalogo, pedidoAdicionarSchema } from "@savepoint/core";
import { NextResponse, type NextRequest } from "next/server";
import { IgdbSemCredenciais, obterJogoIgdb } from "@/lib/igdb/cliente";
import { supabaseServidor, usuarioAtual } from "@/lib/supabase/server";

const erro = (status: number, codigo: string, mensagem: string) => NextResponse.json({ codigo, mensagem }, { status });

/**
 * POST /api/jogos → adiciona um jogo à toca.
 * O servidor busca os dados de novo no IGDB (não confia em capa/título vindos do navegador)
 * e grava tudo numa transação pela função adicionar_jogo.
 */
export async function POST(req: NextRequest) {
  if (!(await usuarioAtual())) return erro(401, "sem_sessao", "Entre na sua conta para adicionar jogos.");

  const pedido = pedidoAdicionarSchema.safeParse(await req.json().catch(() => null));
  if (!pedido.success) return erro(400, "pedido_invalido", "Dados do jogo incompletos.");
  const p = pedido.data;

  let encontrado;
  try {
    encontrado = await obterJogoIgdb(p.idExterno);
  } catch (e) {
    if (e instanceof IgdbSemCredenciais) return erro(503, "sem_credenciais", "A busca ainda não foi configurada: faltam as credenciais do IGDB.");
    return erro(502, "igdb_fora", "A base de jogos não respondeu. Tente de novo em instantes.");
  }
  if (!encontrado) return erro(404, "nao_encontrado", "Esse jogo não foi encontrado na base de jogos.");

  const supabase = await supabaseServidor();
  const { data, error } = await supabase.rpc("adicionar_jogo", {
    p_catalogo: montarItemCatalogo(encontrado.jogo, encontrado.duracaoSegundos),
    p_plataforma_id: p.plataformaId,
    p_status: p.status,
    p_prioridade: p.status === "quero_jogar" ? p.prioridade : null,
    p_iniciado_em: p.status === "jogando" ? p.iniciadoEm : null,
    p_minutos: p.status === "quero_jogar" ? 0 : p.minutos,
  });
  if (error) {
    if (error.code === "P0001") return erro(409, "ja_na_toca", error.message);
    if (error.code === "22023") return erro(400, "pedido_invalido", error.message);
    return erro(500, "falha", "Não foi possível adicionar o jogo. Seus dados estão seguros; tente de novo.");
  }
  return NextResponse.json({ id: data as string }, { status: 201 });
}
