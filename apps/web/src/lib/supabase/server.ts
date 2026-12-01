import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { envSupabase } from "./env";

/** Cliente do servidor, com a sessão lida dos cookies. */
export async function supabaseServidor() {
  const { url, chave } = envSupabase();
  const loja = await cookies();
  return createServerClient(url, chave, {
    cookies: {
      getAll: () => loja.getAll(),
      setAll: (lista) => {
        try {
          for (const { name, value, options } of lista) loja.set(name, value, options);
        } catch {
          // Em Server Components os cookies são só leitura; o proxy renova a sessão.
        }
      },
    },
  });
}

/** Usuário logado (ou null), validado pelo Supabase. */
export async function usuarioAtual() {
  const supabase = await supabaseServidor();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null };
}
