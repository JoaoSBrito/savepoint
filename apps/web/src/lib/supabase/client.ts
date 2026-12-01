"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { envSupabase } from "./env";

let cliente: SupabaseClient | undefined;

/** Cliente do navegador (um só por aba). */
export function supabaseNavegador(): SupabaseClient {
  if (!cliente) {
    const { url, chave } = envSupabase();
    cliente = createBrowserClient(url, chave);
  }
  return cliente;
}
