/** Ordem da fila (“Quero jogar”): uma lista de ids, do primeiro ao último. */

/** Move o item da posição `de` para `para` (índices a partir de 0). */
export function moverNaFila<T>(fila: readonly T[], de: number, para: number): T[] {
  if (de < 0 || de >= fila.length) return [...fila];
  const destino = Math.min(Math.max(para, 0), fila.length - 1);
  const copia = [...fila];
  const [item] = copia.splice(de, 1);
  copia.splice(destino, 0, item as T);
  return copia;
}

/** Sobe um item uma posição (o primeiro continua primeiro). */
export function subirNaFila<T>(fila: readonly T[], item: T): T[] {
  const i = fila.indexOf(item);
  return i > 0 ? moverNaFila(fila, i, i - 1) : [...fila];
}

/** Desce um item uma posição (o último continua último). */
export function descerNaFila<T>(fila: readonly T[], item: T): T[] {
  const i = fila.indexOf(item);
  return i >= 0 && i < fila.length - 1 ? moverNaFila(fila, i, i + 1) : [...fila];
}
