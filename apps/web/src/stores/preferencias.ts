"use client";

import type { Ordenacao } from "@savepoint/core";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type VisaoBiblioteca = "grade" | "lista";

interface Preferencias {
  visaoBiblioteca: VisaoBiblioteca;
  ordenacao: Ordenacao;
  definirVisao: (v: VisaoBiblioteca) => void;
  definirOrdenacao: (o: Ordenacao) => void;
}

/** Preferências deste navegador (não vão para o banco). */
export const usePreferencias = create<Preferencias>()(
  persist(
    (set) => ({
      visaoBiblioteca: "grade",
      ordenacao: "prioridade",
      definirVisao: (visaoBiblioteca) => set({ visaoBiblioteca }),
      definirOrdenacao: (ordenacao) => set({ ordenacao }),
    }),
    { name: "savepoint-preferencias", storage: createJSONStorage(() => localStorage) },
  ),
);
