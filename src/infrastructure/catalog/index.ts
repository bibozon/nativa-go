import type { CatalogRepository } from '../../domain/catalog/repository';
import type { Catalog } from '../../domain/catalog/types';
import { CmsApiClient } from './cms-api-client';
import { CmsCatalogRepository } from './cms-repository';
import { SnapshotCatalogRepository } from './snapshot-repository';

/**
 * ÚNICO lugar que decide qué fuente de datos se usa (composition root).
 *  - Con CMS_URL → CMS en vivo.   - Sin CMS_URL → copia local.
 */
function createCatalogRepository(): CatalogRepository {
  const baseUrl = (process.env.CMS_URL || import.meta.env.CMS_URL || '').trim();
  if (!baseUrl) return new SnapshotCatalogRepository();
  const bypassSecret = (process.env.CMS_BYPASS_SECRET || import.meta.env.CMS_BYPASS_SECRET || '').trim();
  // El sitio es de Brasil: sin este filtro el CMS (multi-país) mezclaría los catálogos de todos los países.
  const country = (process.env.CMS_COUNTRY || import.meta.env.CMS_COUNTRY || 'BR').trim();
  return new CmsCatalogRepository(new CmsApiClient({ baseUrl, bypassSecret, country }), { country });
}

let cached: Promise<Catalog> | null = null;

/** Catálogo cargado una sola vez por build (todas las páginas comparten el resultado). */
export function getCatalog(): Promise<Catalog> {
  cached ??= createCatalogRepository().load();
  return cached;
}
