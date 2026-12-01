import { supabaseServidor } from "@/lib/supabase/server";

/** Primeiro acesso de verdade: nenhum jogo e nenhuma plataforma escolhida. */
export async function precisaDeBoasVindas(): Promise<boolean> {
  const supabase = await supabaseServidor();
  const [jogos, plataformas] = await Promise.all([
    supabase.from("jogos").select("id", { count: "exact", head: true }),
    supabase.from("usuario_plataformas").select("plataforma_id", { count: "exact", head: true }),
  ]);
  if (jogos.error || plataformas.error) return false;
  return (jogos.count ?? 0) === 0 && (plataformas.count ?? 0) === 0;
}
