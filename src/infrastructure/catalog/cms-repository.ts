import type { CatalogRepository } from '../../domain/catalog/repository';
import type { Catalog } from '../../domain/catalog/types';
import type { CmsApiClient } from './cms-api-client';
import { diagnoseCmsCatalog } from './cms-diagnostics';
import { mapCmsCatalog } from './cms-mapper';

/**
 * Lee el catálogo en vivo del CMS.
 * Si el CMS falla o devuelve algo inservible (ej. 0 actividades), el error se propaga y el build falla:
 * es preferible a publicar un sitio vacío o desactualizado.
 */
export class CmsCatalogRepository implements CatalogRepository {
  constructor(
    private readonly client: CmsApiClient,
    private readonly options: { country?: string } = {},
  ) {}

  async load(): Promise<Catalog> {
    const raw = await this.client.fetchCatalog();
    const { errors, warnings } = diagnoseCmsCatalog(raw, this.options);
    warnings.forEach((w) => console.warn(`[catalog] ${w}`));
    if (errors.length > 0) throw new Error(`Catálogo del CMS inservible:\n- ${errors.join('\n- ')}`);
    return { source: 'cms', ...mapCmsCatalog(raw) };
  }
}
