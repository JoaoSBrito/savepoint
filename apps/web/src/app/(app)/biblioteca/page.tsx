import { STATUS, type Status } from "@savepoint/core";
import type { Metadata } from "next";
import { TelaBiblioteca } from "@/telas/biblioteca/TelaBiblioteca";

export const metadata: Metadata = { title: "Biblioteca" };

export default async function Pagina({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const statusInicial = STATUS.includes(status as Status) ? (status as Status) : undefined;
  return <TelaBiblioteca statusInicial={statusInicial} />;
}
