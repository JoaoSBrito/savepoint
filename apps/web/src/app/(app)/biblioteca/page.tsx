import { STATUS, type Status } from "@savepoint/core";
import type { Metadata } from "next";
import { TelaBiblioteca } from "@/telas/biblioteca/TelaBiblioteca";

export const metadata: Metadata = { title: "Biblioteca" };

export default async function Pagina({ searchParams }: { searchParams: Promise<{ status?: string; busca?: string }> }) {
  const { status, busca } = await searchParams;
  const statusInicial = STATUS.includes(status as Status) ? (status as Status) : undefined;
  return <TelaBiblioteca statusInicial={statusInicial} buscaInicial={busca?.slice(0, 80)} />;
}
