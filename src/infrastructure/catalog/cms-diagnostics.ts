import { CATEGORY_TAXONOMY } from '../../domain/catalog/taxonomy';
import type { CmsCatalog } from './cms-types';

export interface CmsDiagnosis {
  /** Problemas que hacen inútil publicar el sitio: el build debe fallar. */
  errors: string[];
  /** Datos raros pero publicables: se avisan en el log del build. */
  warnings: string[];
}

/**
 * Revisa lo que devolvió el CMS ANTES de traducirlo. Función pura (la usan el build y `npm run cms:check`).
 * Principio: ante la duda, un build que falla con un mensaje claro es mejor que un sitio publicado vacío.
 */
export function diagnoseCmsCatalog(raw: CmsCatalog, context: { country?: string } = {}): CmsDiagnosis {
  const errors: string[] = [];
  const warnings: string[] = [];
  const where = context.country ? ` para el país "${context.country}"` : '';

  if (raw.experiences.length === 0) {
    errors.push(
      `El CMS devolvió 0 actividades${where}. Revisa CMS_COUNTRY y que haya actividades publicadas de operadores aprobados.`,
    );
  }
  if (raw.cities.length === 0) {
    errors.push(`El CMS devolvió 0 ciudades${where}.`);
  }

  const cityIds = new Set(raw.cities.map((c) => c.id));
  const cityNames = new Set(raw.cities.map((c) => c.name));
  const orphans = raw.experiences.filter((e) => !(e.city.id && cityIds.has(e.city.id)) && !cityNames.has(e.city.name));
  if (orphans.length > 0) {
    const names = [...new Set(orphans.map((e) => e.city.name))].join(', ');
    warnings.push(`${orphans.length} actividad(es) se omiten porque su ciudad no está en la lista de ciudades del CMS: ${names}.`);
  }

  const ids = new Set<string>();
  let duplicated = 0;
  for (const e of raw.experiences) {
    if (ids.has(e.id)) duplicated++;
    ids.add(e.id);
  }
  if (duplicated > 0) warnings.push(`${duplicated} actividad(es) con id repetido.`);

  const invalid = raw.experiences.filter(
    (e) => !Number.isFinite(Number(e.price)) || Number(e.price) <= 0 || !Number.isFinite(Number(e.durationMinutes)) || Number(e.durationMinutes) <= 0,
  );
  if (invalid.length > 0) {
    warnings.push(`${invalid.length} actividad(es) con precio o duración inválidos (ej: "${invalid[0].title}").`);
  }

  const untranslated = [...new Set(raw.experiences.map((e) => e.category.slug))].filter((slug) => !(slug in CATEGORY_TAXONOMY));
  if (untranslated.length > 0) {
    warnings.push(
      `Categorías sin traducción al portugués (se muestran con el nombre del CMS): ${untranslated.join(', ')}. Añádelas en domain/catalog/taxonomy.ts.`,
    );
  }

  return { errors, warnings };
}
