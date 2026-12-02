import type { Metadata } from "next";
import { TelaEstatisticas } from "@/telas/estatisticas/TelaEstatisticas";

export const metadata: Metadata = { title: "Estatísticas" };

export default function Pagina() {
  return <TelaEstatisticas />;
}
