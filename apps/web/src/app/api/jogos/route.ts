import { hojeEmSaoPaulo, montarItemCatalogo, pedidoAdicionarSchema } from "@savepoint/core";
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
  if (!pedido.success) return erro(400, "pedido_invalido", pedido.error.issues.find((i) => i.code === "custom")?.message ?? "Dados do jogo incompletos.");
  const p = pedido.data;
  const hoje = hojeEmSaoPaulo();
  if ((p.iniciadoEm && p.iniciadoEm > hoje) || (p.concluidoEm && p.concluidoEm > hoje)) return erro(400, "pedido_invalido", "As datas não podem estar no futuro.");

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
    // Datas nulas = “não lembro”: o banco não inventa nenhuma ao cadastrar.
    p_iniciado_em: p.status === "quero_jogar" ? null : p.iniciadoEm,
    p_minutos: p.status === "quero_jogar" ? 0 : p.minutos,
    p_concluido_em: p.status === "concluido" ? p.concluidoEm : null,
    p_nota: p.status === "concluido" ? p.nota : null,
  });
  if (error) {
    if (error.code === "P0001") return erro(error.message.startsWith("Esse jogo já está") ? 409 : 400, error.message.startsWith("Esse jogo já está") ? "ja_na_toca" : "pedido_invalido", error.message);
    if (error.code === "22023") return erro(400, "pedido_invalido", error.message);
    return erro(500, "falha", "Não foi possível adicionar o jogo. Seus dados estão seguros; tente de novo.");
  }
  return NextResponse.json({ id: data as string }, { status: 201 });
}
