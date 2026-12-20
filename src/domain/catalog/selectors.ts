import type { Activity } from './types';

/**
 * Elige actividades destacadas con variedad: alterna entre ciudades y, dentro de cada una,
 * prefiere categorías que aún no aparecieron. Función pura (fácil de probar).
 */
export function pickFeatured(activities: Activity[], limit = 6): Activity[] {
  const queues = new Map<string, Activity[]>();
  for (const a of activities) {
    const q = queues.get(a.city.id) ?? [];
    q.push(a);
    queues.set(a.city.id, q);
  }

  const usedCategories = new Set<string>();
  const picked: Activity[] = [];
  while (picked.length < limit && [...queues.values()].some((q) => q.length > 0)) {
    for (const queue of queues.values()) {
      if (picked.length >= limit || queue.length === 0) continue;
      const fresh = queue.findIndex((a) => !usedCategories.has(a.category.slug));
      const [choice] = queue.splice(fresh >= 0 ? fresh : 0, 1);
      usedCategories.add(choice.category.slug);
      picked.push(choice);
    }
  }
  return picked;
}

export interface CategoryCount {
  slug: string;
  label: string;
  emoji: string;
  count: number;
}

/** Categorías presentes en un conjunto de actividades, con su cantidad, ordenadas por nombre. */
export function countCategories(activities: Activity[]): CategoryCount[] {
  const map = new Map<string, CategoryCount>();
  for (const a of activities) {
    const entry = map.get(a.category.slug) ?? {
      slug: a.category.slug,
      label: a.category.label,
      emoji: a.category.emoji,
      count: 0,
    };
    entry.count++;
    map.set(a.category.slug, entry);
  }
  return [...map.values()].sort((x, y) => x.label.localeCompare(y.label, 'pt-BR'));
}

/** Actividades de una categoría (por slug). Devuelve una lista nueva; no modifica la original. */
export function filterByCategory(activities: Activity[], categorySlug: string): Activity[] {
  return activities.filter((a) => a.category.slug === categorySlug);
}

/** Orden estable para listados: por ciudad y luego por título. */
export function sortForListing(activities: Activity[]): Activity[] {
  return [...activities].sort(
    (a, b) =>
      a.city.name.localeCompare(b.city.name, 'pt-BR') || a.title.localeCompare(b.title, 'pt-BR'),
  );
}

/**
 * Actividades relacionadas: prioriza la misma ciudad y, dentro de ella, categorías distintas
 * a la actual (más variedad para quien explora). Completa con otras ciudades si faltan.
 */
export function pickRelated(current: Activity, all: Activity[], limit = 3): Activity[] {
  const score = (a: Activity) =>
    (a.city.id === current.city.id ? 2 : 0) + (a.category.slug !== current.category.slug ? 1 : 0);
  return all
    .filter((a) => a.id !== current.id)
    .sort((a, b) => score(b) - score(a) || a.title.localeCompare(b.title, 'pt-BR'))
    .slice(0, limit);
}
