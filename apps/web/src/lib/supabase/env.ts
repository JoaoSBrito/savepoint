/** Variáveis públicas do Supabase, conferidas uma vez. */
export function envSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !chave) {
    throw new Error(
      "Faltam NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Copie apps/web/.env.example para apps/web/.env.local e preencha.",
    );
  }
  return { url, chave };
}
