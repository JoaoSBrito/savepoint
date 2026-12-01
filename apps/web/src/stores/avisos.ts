"use client";

import { create } from "zustand";

export interface Aviso {
  id: number;
  mensagem: string;
  tipo: "sucesso" | "erro";
  acao?: { rotulo: string; aoClicar: () => void };
}

interface EstadoAvisos {
  aviso: Aviso | null;
  mostrar: (aviso: Omit<Aviso, "id">) => void;
  fechar: () => void;
}

let proximo = 1;

/** Um aviso por vez no rodapé (o novo substitui o anterior). */
export const useAvisos = create<EstadoAvisos>((set) => ({
  aviso: null,
  mostrar: (aviso) => set({ aviso: { ...aviso, id: proximo++ } }),
  fechar: () => set({ aviso: null }),
}));
