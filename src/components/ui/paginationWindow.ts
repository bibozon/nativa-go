/**
 * Qué números de página mostrar: siempre la primera y la última, la actual y sus vecinas;
 * el resto se resume con "…" (salvo que esconda solo 1 o 2 páginas: entonces se muestran). Con 12 páginas, en la 6: 1 … 5 6 7 … 12.
 * Función pura (el catálogo real puede tener cientos de páginas).
 */
export type PageItem = number | 'gap';

export function paginationWindow(current: number, last: number, neighbours = 1): PageItem[] {
  if (last <= 1) return last === 1 ? [1] : [];
  const wanted = new Set<number>([1, last]);
  for (let n = current - neighbours; n <= current + neighbours; n++) {
    if (n >= 1 && n <= last) wanted.add(n);
  }
  const sorted = [...wanted].sort((a, b) => a - b);

  const items: PageItem[] = [];
  sorted.forEach((n, i) => {
    const previous = sorted[i - 1];
    if (previous !== undefined) {
      const hidden = n - previous - 1;
      if (hidden >= 1 && hidden <= 2) {
        // Un "…" que esconde 1 o 2 páginas ocupa casi lo mismo que mostrarlas: se muestran.
        for (let hiddenPage = previous + 1; hiddenPage < n; hiddenPage++) items.push(hiddenPage);
      } else if (hidden > 2) {
        items.push('gap');
      }
    }
    items.push(n);
  });
  return items;
}
