import type { Metadata } from "next";
import { TelaDetalhesJogo } from "@/telas/detalhes-jogo/TelaDetalhesJogo";

export const metadata: Metadata = { title: "Detalhes do jogo" };

export default async function Pagina({ params }: { params: Promise<{ jogoId: string }> }) {
  const { jogoId } = await params;
  return <TelaDetalhesJogo jogoId={jogoId} />;
}
