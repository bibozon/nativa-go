import type { Catalog } from './types';

/**
 * CONTRATO de acceso al catálogo (principio de inversión de dependencias).
 * Las páginas y componentes dependen de esta interfaz, nunca de una fuente concreta.
 * Para añadir otra fuente (otro CMS, un JSON, una API nueva) se crea una clase que la
 * implemente en infrastructure/catalog/ — sin tocar páginas ni componentes.
 */
export interface CatalogRepository {
  load(): Promise<Catalog>;
}
