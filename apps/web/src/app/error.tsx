"use client";

import { TelaAviso } from "@/componentes/TelaAviso";

/** Erro inesperado em qualquer tela: tranquiliza e deixa tentar de novo. */
export default function Erro({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <TelaAviso titulo="Algo deu errado por aqui" descricao="Seus dados estão seguros. Tente de novo; se continuar, recarregue a página." onTentarDeNovo={reset} />;
}
