import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CatalogRepository } from '../../src/domain/catalog/repository';
import type { CmsApiClient } from '../../src/infrastructure/catalog/cms-api-client';
import { CmsCatalogRepository } from '../../src/infrastructure/catalog/cms-repository';
import { SnapshotCatalogRepository } from '../../src/infrastructure/catalog/snapshot-repository';
import { makeCmsCatalog, makeExperience } from '../helpers/builders';

afterEach(() => vi.restoreAllMocks());

/** Ambos repositorios cumplen el mismo contrato: se pueden intercambiar (Liskov). */
describe('contrato CatalogRepository', () => {
  const clientReturning = (data: ReturnType<typeof makeCmsCatalog>) =>
    ({ fetchCatalog: vi.fn().mockResolvedValue(data) }) as unknown as CmsApiClient;

  const implementations: [string, CatalogRepository][] = [
    ['SnapshotCatalogRepository', new SnapshotCatalogRepository()],
    ['CmsCatalogRepository', new CmsCatalogRepository(clientReturning(makeCmsCatalog()))],
  ];

  it.each(implementations)('%s devuelve un catálogo con la forma del dominio', async (_name, repo) => {
    const catalog = await repo.load();
    expect(['cms', 'snapshot']).toContain(catalog.source);
    expect(Array.isArray(catalog.cities)).toBe(true);
    expect(Array.isArray(catalog.activities)).toBe(true);
    expect(typeof catalog.hasSampleData).toBe('boolean');
  });
});

describe('SnapshotCatalogRepository', () => {
  it('marca el origen como "snapshot"', async () => {
    expect((await new SnapshotCatalogRepository().load()).source).toBe('snapshot');
  });

  it('carga las 18 actividades de ejemplo en 3 ciudades', async () => {
    const catalog = await new SnapshotCatalogRepository().load();
    expect(catalog.activities).toHaveLength(18);
    expect(catalog.cities).toHaveLength(3);
  });

  it('todas las actividades tienen slug único (las URLs no pueden chocar)', async () => {
    const { activities } = await new SnapshotCatalogRepository().load();
    expect(new Set(activities.map((a) => a.slug)).size).toBe(activities.length);
  });

  it('todas las actividades tienen datos mínimos válidos', async () => {
    const { activities } = await new SnapshotCatalogRepository().load();
    for (const a of activities) {
      expect(a.title).not.toBe('');
      expect(a.priceBRL).toBeGreaterThan(0);
      expect(a.durationMinutes).toBeGreaterThan(0);
      expect(a.slug).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it('el snapshot se detecta como datos de ejemplo (el sitio saldrá noindex)', async () => {
    expect((await new SnapshotCatalogRepository().load()).hasSampleData).toBe(true);
  });
});

describe('CmsCatalogRepository', () => {
  it('marca el origen como "cms" y traduce con el mapper', async () => {
    const client = { fetchCatalog: vi.fn().mockResolvedValue(makeCmsCatalog()) } as unknown as CmsApiClient;
    const catalog = await new CmsCatalogRepository(client).load();
    expect(catalog.source).toBe('cms');
    expect(catalog.activities).toHaveLength(1);
  });

  it('el build falla con un mensaje claro si el CMS devuelve 0 actividades (no se publica un sitio vacío)', async () => {
    const empty = makeCmsCatalog({ experiences: [] });
    const client = { fetchCatalog: vi.fn().mockResolvedValue(empty) } as unknown as CmsApiClient;
    await expect(new CmsCatalogRepository(client, { country: 'BR' }).load()).rejects.toThrow(/0 actividades.*BR/s);
  });

  it('los avisos del diagnóstico salen en el log del build pero no lo detienen', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const raw = makeCmsCatalog({ experiences: [makeExperience(), makeExperience({ id: 'zzz', city: { id: '9', name: 'Atlantis' } })] });
    const client = { fetchCatalog: vi.fn().mockResolvedValue(raw) } as unknown as CmsApiClient;
    const catalog = await new CmsCatalogRepository(client).load();
    expect(catalog.activities).toHaveLength(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('[catalog]'));
  });

  it('propaga el error si el CMS falla (el build debe fallar, no publicar vacío)', async () => {
    const client = { fetchCatalog: vi.fn().mockRejectedValue(new Error('CMS caído')) } as unknown as CmsApiClient;
    await expect(new CmsCatalogRepository(client).load()).rejects.toThrow('CMS caído');
  });
});
