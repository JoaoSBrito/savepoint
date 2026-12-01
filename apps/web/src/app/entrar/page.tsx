import type { Metadata } from "next";
import { TelaEntrar } from "@/telas/entrar/TelaEntrar";

export const metadata: Metadata = { title: "Entrar" };

export default async function Pagina({ searchParams }: { searchParams: Promise<{ voltar?: string }> }) {
  const { voltar } = await searchParams;
  return <TelaEntrar voltar={voltar} />;
}
