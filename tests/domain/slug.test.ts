import { describe, expect, it } from 'vitest';
import { slugify } from '../../src/domain/catalog/slug';

describe('slugify', () => {
  it('quita acentos y pasa a minúsculas', () => {
    expect(slugify('Armação dos Búzios')).toBe('armacao-dos-buzios');
  });

  it('colapsa símbolos y espacios repetidos en un solo guion', () => {
    expect(slugify('Mergulho  &  Snorkel!!')).toBe('mergulho-snorkel');
  });

  it('no deja guiones al inicio ni al final', () => {
    expect(slugify('  ¡Olá, mundo!  ')).toBe('ola-mundo');
  });

  it('devuelve cadena vacía si no queda nada utilizable', () => {
    expect(slugify('***')).toBe('');
  });
});
