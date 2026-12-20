import { describe, expect, it } from 'vitest';
import { paginationWindow } from '../../src/components/ui/paginationWindow';

describe('paginationWindow', () => {
  it('con una sola página muestra solo la 1; sin páginas, nada', () => {
    expect(paginationWindow(1, 1)).toEqual([1]);
    expect(paginationWindow(1, 0)).toEqual([]);
  });

  it('con pocas páginas las muestra todas, sin huecos', () => {
    expect(paginationWindow(2, 4)).toEqual([1, 2, 3, 4]);
    expect(paginationWindow(1, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it('en el medio: primera, vecinas de la actual y última, con huecos', () => {
    expect(paginationWindow(6, 12)).toEqual([1, 'gap', 5, 6, 7, 'gap', 12]);
  });

  it('al inicio y al final solo hay un hueco', () => {
    expect(paginationWindow(1, 12)).toEqual([1, 2, 'gap', 12]);
    expect(paginationWindow(12, 12)).toEqual([1, 'gap', 11, 12]);
  });

  it('un "…" que escondería solo 1 o 2 páginas se sustituye por ellas', () => {
    expect(paginationWindow(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(paginationWindow(4, 8)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(paginationWindow(1, 9)).toEqual([1, 2, 'gap', 9]); // esconde 6 páginas: sí se resume
  });

  it('siempre incluye la actual, la primera y la última, en orden y sin repetir', () => {
    for (let last = 1; last <= 30; last++) {
      for (let current = 1; current <= last; current++) {
        const nums = paginationWindow(current, last).filter((x): x is number => x !== 'gap');
        expect(nums).toContain(current);
        expect(nums).toContain(1);
        expect(nums).toContain(last);
        expect(nums).toEqual([...new Set(nums)].sort((a, b) => a - b));
      }
    }
  });

  it('nunca muestra más de 9 elementos, por grande que sea el catálogo (el control no se desborda en móvil)', () => {
    for (const last of [10, 50, 200]) {
      for (let current = 1; current <= last; current++) {
        expect(paginationWindow(current, last).length).toBeLessThanOrEqual(9);
      }
    }
  });
});
