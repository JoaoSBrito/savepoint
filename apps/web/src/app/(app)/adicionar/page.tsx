import type { Metadata } from "next";
import { TelaAdicionarJogo } from "@/telas/adicionar-jogo/TelaAdicionarJogo";

export const metadata: Metadata = { title: "Novo jogo" };

export default function Pagina() {
  return <TelaAdicionarJogo />;
}
