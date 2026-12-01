import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { envSupabase } from "./env";

/** Rotas abertas sem login. */
export const ROTAS_PUBLICAS = ["/entrar"];

/**
 * Renova a sessão a cada requisição e manda para /entrar quem não está logado.
 * Quem já está logado e abre /entrar vai para o Início.
 */
export async function atualizarSessao(req: NextRequest) {
  let resposta = NextResponse.next({ request: req });
  const { url, chave } = envSupabase();
  const supabase = createServerClient(url, chave, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (lista) => {
        for (const { name, value } of lista) req.cookies.set(name, value);
        resposta = NextResponse.next({ request: req });
        for (const { name, value, options } of lista) resposta.cookies.set(name, value, options);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const logado = Boolean(data?.claims?.sub);
  const caminho = req.nextUrl.pathname;
  const publica = ROTAS_PUBLICAS.some((r) => caminho === r || caminho.startsWith(`${r}/`));

  if (!logado && !publica && !caminho.startsWith("/api/")) {
    const destino = req.nextUrl.clone();
    destino.pathname = "/entrar";
    destino.search = caminho === "/" ? "" : `?voltar=${encodeURIComponent(caminho)}`;
    return NextResponse.redirect(destino);
  }
  if (logado && publica) {
    const destino = req.nextUrl.clone();
    destino.pathname = "/";
    destino.search = "";
    return NextResponse.redirect(destino);
  }
  return resposta;
}
