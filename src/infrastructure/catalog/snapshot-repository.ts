import snapshot from '../../data/catalog.snapshot.json';
import type { CatalogRepository } from '../../domain/catalog/repository';
import type { Catalog } from '../../domain/catalog/types';
import { mapCmsCatalog } from './cms-mapper';
import type { CmsCatalog } from './cms-types';

/** Lee la copia local (src/data/catalog.snapshot.json). Para desarrollo sin CMS. */
export class SnapshotCatalogRepository implements CatalogRepository {
  async load(): Promise<Catalog> {
    return { source: 'snapshot', ...mapCmsCatalog(snapshot as unknown as CmsCatalog) };
  }
}
