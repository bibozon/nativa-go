import { describe, expect, it } from 'vitest';
import { formatBRL, formatDuration } from '../../src/domain/catalog/format';

// Intl usa un espacio duro (U+00A0) entre "R$" y el número: lo normalizamos para comparar.
const plain = (s: string) => s.replace(/\u00a0/g, ' ');

describe('formatBRL', () => {
  it('formatea en reales con coma decimal', () => {
    expect(plain(formatBRL(150))).toBe('R$ 150,00');
    expect(plain(formatBRL(89.9))).toBe('R$ 89,90');
  });

  it('usa punto como separador de miles', () => {
    expect(plain(formatBRL(1234.5))).toBe('R$ 1.234,50');
  });
});

describe('formatDuration', () => {
  it('muestra minutos si dura menos de una hora', () => {
    expect(formatDuration(45)).toBe('45 min');
  });

  it('muestra horas exactas sin minutos', () => {
    expect(formatDuration(120)).toBe('2 h');
  });

  it('combina horas y minutos', () => {
    expect(formatDuration(150)).toBe('2 h 30 min');
  });

  it('trata 60 minutos como una hora', () => {
    expect(formatDuration(60)).toBe('1 h');
  });
});
