"use client";

import type { Ordenacao } from "@savepoint/core";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type VisaoBiblioteca = "grade" | "lista" | "kanban";

interface Preferencias {
  visaoBiblioteca: VisaoBiblioteca;
  ordenacao: Ordenacao;
  /** Lembretes de pausados dispensados: id do jogo → dia em que foi dispensado. */
  lembretesDispensados: Record<string, string>;
  definirVisao: (v: VisaoBiblioteca) => void;
  definirOrdenacao: (o: Ordenacao) => void;
  dispensarLembrete: (jogoId: string, dia: string) => void;
}

/** Preferências deste navegador (não vão para o banco). */
export const usePreferencias = create<Preferencias>()(
  persist(
    (set) => ({
      visaoBiblioteca: "grade",
      ordenacao: "prioridade",
      lembretesDispensados: {},
      definirVisao: (visaoBiblioteca) => set({ visaoBiblioteca }),
      definirOrdenacao: (ordenacao) => set({ ordenacao }),
      dispensarLembrete: (jogoId, dia) => set((s) => ({ lembretesDispensados: { ...s.lembretesDispensados, [jogoId]: dia } })),
    }),
    { name: "savepoint-preferencias", storage: createJSONStorage(() => localStorage) },
  ),
);
