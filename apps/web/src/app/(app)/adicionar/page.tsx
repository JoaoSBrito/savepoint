import type { Metadata } from "next";
import { TelaEmBreve } from "@/componentes/TelaEmBreve";

export const metadata: Metadata = { title: "Novo jogo" };

export default function Pagina() {
  return <TelaEmBreve titulo="Novo jogo na toca" etapa={3} />;
}
