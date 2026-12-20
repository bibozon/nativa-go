import { describe, expect, it } from 'vitest';
import {
  countCategories,
  filterByCategory,
  pickFeatured,
  pickRelated,
  sortForListing,
} from '../../src/domain/catalog/selectors';
import { makeActivity, makeCategory, makeCity } from '../helpers/builders';

const buzios = makeCity({ id: 'b', name: 'Búzios', slug: 'buzios' });
const cabo = makeCity({ id: 'c', name: 'Cabo Frio', slug: 'cabo-frio' });
const arraial = makeCity({ id: 'a', name: 'Arraial do Cabo', slug: 'arraial-do-cabo' });

const playa = makeCategory({ slug: 'playa', label: 'Praia' });
const aventura = makeCategory({ slug: 'aventura', label: 'Aventura' });
const cultura = makeCategory({ slug: 'cultura', label: 'Cultura' });

describe('pickFeatured', () => {
  it('alterna entre ciudades en lugar de agotar la primera', () => {
    const list = [
      makeActivity({ city: buzios, category: playa }),
      makeActivity({ city: buzios, category: aventura }),
      makeActivity({ city: cabo, category: playa }),
      makeActivity({ city: arraial, category: cultura }),
    ];
    const cities = pickFeatured(list, 3).map((a) => a.city.id);
    expect(new Set(cities).size).toBe(3);
  });

  it('prefiere categorías que todavía no aparecieron', () => {
    const list = [
      makeActivity({ city: buzios, category: playa }),
      makeActivity({ city: buzios, category: playa }),
      makeActivity({ city: buzios, category: aventura }),
    ];
    const picked = pickFeatured(list, 2).map((a) => a.category.slug);
    expect(picked).toEqual(['playa', 'aventura']);
  });

  it('respeta el límite y no repite actividades', () => {
    const list = Array.from({ length: 10 }, () => makeActivity({ city: buzios }));
    const picked = pickFeatured(list, 4);
    expect(picked).toHaveLength(4);
    expect(new Set(picked.map((a) => a.id)).size).toBe(4);
  });

  it('devuelve todo si hay menos actividades que el límite', () => {
    expect(pickFeatured([makeActivity(), makeActivity()], 6)).toHaveLength(2);
  });

  it('devuelve lista vacía sin actividades', () => {
    expect(pickFeatured([])).toEqual([]);
  });

  it('no modifica la lista original', () => {
    const list = [makeActivity({ city: buzios }), makeActivity({ city: cabo })];
    const snapshot = [...list];
    pickFeatured(list);
    expect(list).toEqual(snapshot);
  });
});

describe('countCategories', () => {
  it('cuenta actividades por categoría', () => {
    const list = [
      makeActivity({ category: playa }),
      makeActivity({ category: playa }),
      makeActivity({ category: aventura }),
    ];
    const counts = countCategories(list);
    expect(counts.find((c) => c.slug === 'playa')?.count).toBe(2);
    expect(counts.find((c) => c.slug === 'aventura')?.count).toBe(1);
  });

  it('ordena alfabéticamente por etiqueta (pt-BR)', () => {
    const list = [
      makeActivity({ category: playa }),
      makeActivity({ category: aventura }),
      makeActivity({ category: cultura }),
    ];
    expect(countCategories(list).map((c) => c.label)).toEqual(['Aventura', 'Cultura', 'Praia']);
  });

  it('devuelve vacío sin actividades', () => {
    expect(countCategories([])).toEqual([]);
  });
});

describe('sortForListing', () => {
  it('ordena por ciudad y luego por título', () => {
    const a = makeActivity({ city: cabo, title: 'Zip line' });
    const b = makeActivity({ city: arraial, title: 'Mergulho' });
    const c = makeActivity({ city: cabo, title: 'Barco' });
    expect(sortForListing([a, b, c]).map((x) => x.title)).toEqual(['Mergulho', 'Barco', 'Zip line']);
  });

  it('no modifica la lista original', () => {
    const list = [makeActivity({ title: 'B' }), makeActivity({ title: 'A' })];
    const first = list[0];
    sortForListing(list);
    expect(list[0]).toBe(first);
  });

  it('ordena bien los acentos', () => {
    const list = [makeActivity({ title: 'Éden' }), makeActivity({ title: 'Zebra' }), makeActivity({ title: 'Abacaxi' })];
    expect(sortForListing(list).map((x) => x.title)).toEqual(['Abacaxi', 'Éden', 'Zebra']);
  });
});

describe('pickRelated', () => {
  it('nunca incluye la actividad actual', () => {
    const current = makeActivity({ city: buzios });
    const related = pickRelated(current, [current, makeActivity({ city: buzios })]);
    expect(related.some((a) => a.id === current.id)).toBe(false);
  });

  it('prioriza la misma ciudad con categoría distinta', () => {
    const current = makeActivity({ city: buzios, category: playa });
    const sameCityOtherCat = makeActivity({ city: buzios, category: aventura, title: 'A' });
    const sameCitySameCat = makeActivity({ city: buzios, category: playa, title: 'B' });
    const otherCity = makeActivity({ city: cabo, category: aventura, title: 'C' });
    const related = pickRelated(current, [otherCity, sameCitySameCat, sameCityOtherCat], 3);
    expect(related.map((a) => a.id)).toEqual([sameCityOtherCat.id, sameCitySameCat.id, otherCity.id]);
  });

  it('respeta el límite', () => {
    const current = makeActivity();
    const others = Array.from({ length: 8 }, () => makeActivity());
    expect(pickRelated(current, [current, ...others], 3)).toHaveLength(3);
  });

  it('devuelve vacío si es la única actividad', () => {
    const current = makeActivity();
    expect(pickRelated(current, [current])).toEqual([]);
  });
});

describe('filterByCategory', () => {
  it('devuelve solo las actividades de esa categoría', () => {
    const a = makeActivity({ category: playa });
    const b = makeActivity({ category: aventura });
    const c = makeActivity({ category: playa });
    expect(filterByCategory([a, b, c], 'playa').map((x) => x.id)).toEqual([a.id, c.id]);
  });

  it('devuelve vacío si ninguna coincide', () => {
    expect(filterByCategory([makeActivity({ category: playa })], 'cultura')).toEqual([]);
  });

  it('devuelve una lista nueva y no modifica la original', () => {
    const list = [makeActivity({ category: playa })];
    const result = filterByCategory(list, 'playa');
    expect(result).not.toBe(list);
    expect(list).toHaveLength(1);
  });
});
