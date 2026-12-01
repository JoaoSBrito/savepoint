import type { Metadata } from "next";
import { TelaEmBreve } from "@/componentes/TelaEmBreve";

export const metadata: Metadata = { title: "Início" };

export default function Pagina() {
  return <TelaEmBreve titulo="Início" etapa={4} />;
}
