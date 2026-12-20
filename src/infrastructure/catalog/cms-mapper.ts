import { slugify } from '../../domain/catalog/slug';
import { toCategory } from '../../domain/catalog/taxonomy';
import type { Activity, Catalog, City } from '../../domain/catalog/types';
import type { CmsCatalog } from './cms-types';

const SAMPLE_OPERATOR_PREFIX = /^\[PRUEBA\]\s*/;
const SAMPLE_DESCRIPTION = /dado fict[ií]cio/i;

/** Traduce la forma del CMS a los tipos del dominio. Función pura: no hace red ni lee entorno. */
export function mapCmsCatalog(raw: CmsCatalog): Omit<Catalog, 'source'> {
  const citiesById = new Map<string, City>();
  const citiesByName = new Map<string, City>();
  for (const c of raw.cities) {
    const city: City = { id: c.id, name: c.name, slug: slugify(c.name), activityCount: 0 };
    citiesById.set(c.id, city);
    citiesByName.set(c.name, city);
  }

  // Fotos de destino del CMS: se enlazan a la ciudad por nombre (el CMS usa el nombre como título del slide).
  for (const slide of raw.visual?.destinations ?? []) {
    const match = [...citiesById.values()].find((c) => c.slug === slugify(slide.title));
    if (match && slide.imageUrl && !match.imageUrl) match.imageUrl = slide.imageUrl;
  }

  const activities: Activity[] = [];
  for (const e of raw.experiences) {
    const city = (e.city.id && citiesById.get(e.city.id)) || citiesByName.get(e.city.name);
    if (!city) continue; // ciudad que el CMS no lista: se omite
    city.activityCount++;

    const operator = e.operator?.name ?? '';
    const description = e.description ?? '';
    activities.push({
      id: e.id,
      slug: `${slugify(e.title)}-${e.id.slice(-6)}`,
      title: e.title,
      description: description.replace(/\[PRUEBA\]\s*/g, ''),
      priceBRL: Number(e.price),
      durationMinutes: Number(e.durationMinutes),
      capacity: Number(e.capacity),
      image: e.image,
      category: toCategory(e.category.slug, e.category.name),
      city,
      operatorName: operator.replace(SAMPLE_OPERATOR_PREFIX, ''),
      isSample: SAMPLE_OPERATOR_PREFIX.test(operator) || SAMPLE_DESCRIPTION.test(description),
    });
  }

  return {
    cities: [...citiesById.values()].filter((c) => c.activityCount > 0),
    activities,
    hasSampleData: activities.some((a) => a.isSample),
  };
}
