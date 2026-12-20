import { describe, expect, it } from 'vitest';
import { CATEGORY_TAXONOMY, toCategory } from '../../src/domain/catalog/taxonomy';

describe('toCategory', () => {
  it('traduce una categoría conocida al portugués (etiqueta y slug de URL)', () => {
    expect(toCategory('playa', 'Playa')).toMatchObject({ slug: 'praia', label: 'Praia' });
  });

  it('el slug del sitio es el portugués, no el del CMS', () => {
    expect(toCategory('senderismo', 'Senderismo').slug).toBe('trilhas');
    expect(toCategory('paseos-barco', 'Paseos en barco').slug).toBe('passeios-de-barco');
  });

  it('usa el nombre y el slug del CMS y un emoji genérico si la categoría es desconocida', () => {
    expect(toCategory('astronomia', 'Astronomia')).toEqual({
      slug: 'astronomia',
      label: 'Astronomia',
      emoji: '✨',
    });
  });
});

describe('CATEGORY_TAXONOMY (reglas que protegen las URLs)', () => {
  const entries = Object.entries(CATEGORY_TAXONOMY);

  it('cada slug del sitio es único (dos categorías no pueden compartir URL)', () => {
    const slugs = entries.map(([, c]) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('cada slug es válido para una URL: minúsculas, números y guiones, sin acentos', () => {
    for (const [, c] of entries) expect(c.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('cada categoría tiene etiqueta y emoji', () => {
    for (const [, c] of entries) {
      expect(c.label).not.toBe('');
      expect(c.emoji).not.toBe('');
    }
  });
});
