import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CmsApiClient } from '../../src/infrastructure/catalog/cms-api-client';
import { makeExperience } from '../helpers/builders';

/** Simula la API pública del CMS: reparte las experiencias en páginas como lo hace el servidor real. */
function fakeCms(experiences: ReturnType<typeof makeExperience>[], options: { failOn?: string } = {}) {
  const calls: { url: string; headers: Record<string, string> }[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, headers: (init?.headers ?? {}) as Record<string, string> });
    if (options.failOn && url.includes(options.failOn)) {
      return new Response('boom', { status: 500 });
    }
    if (url.includes('/api/catalog/cities')) {
      return Response.json([{ id: '25', name: 'Cabo Frio', slug: 'cabo-frio' }]);
    }
    if (url.includes('/api/catalog/country-visual')) {
      if (options.failOn === 'country-visual') return new Response('boom', { status: 500 });
      return Response.json({
        hero: [],
        photoSlider: [],
        destinations: [{ imageUrl: 'https://img.test/cabo-frio.jpg', title: 'Cabo Frio', emoji: '🌊' }],
      });
    }
    if (url.includes('/api/catalog/categories')) {
      return Response.json({ categories: [{ id: '1', name: 'Praia', slug: 'playa' }] });
    }
    const params = new URL(url).searchParams;
    const limit = Number(params.get('limit'));
    const page = Number(params.get('page'));
    return Response.json(experiences.slice((page - 1) * limit, page * limit));
  });
  vi.stubGlobal('fetch', fetchMock);
  return { calls, fetchMock };
}

const many = (n: number) => Array.from({ length: n }, (_, i) => makeExperience({ id: `exp-${i}` }));

describe('CmsApiClient', () => {
  beforeEach(() => vi.unstubAllGlobals());
  afterEach(() => vi.unstubAllGlobals());

  it('junta ciudades, categorías y experiencias', async () => {
    fakeCms(many(3));
    const catalog = await new CmsApiClient({ baseUrl: 'https://cms.test/cms' }).fetchCatalog();
    expect(catalog.cities).toHaveLength(1);
    expect(catalog.categories).toHaveLength(1);
    expect(catalog.experiences).toHaveLength(3);
  });

  it('recorre todas las páginas de experiencias', async () => {
    const { calls } = fakeCms(many(25));
    const catalog = await new CmsApiClient({ baseUrl: 'https://cms.test/cms', pageSize: 10 }).fetchCatalog();
    expect(catalog.experiences).toHaveLength(25);
    expect(calls.filter((c) => c.url.includes('/experiences'))).toHaveLength(3);
  });

  it('se detiene cuando una página llega incompleta', async () => {
    const { calls } = fakeCms(many(10));
    await new CmsApiClient({ baseUrl: 'https://cms.test/cms', pageSize: 10 }).fetchCatalog();
    // 10 exactos: la página 2 llega vacía y corta el ciclo.
    expect(calls.filter((c) => c.url.includes('/experiences'))).toHaveLength(2);
  });

  it('evita bucles infinitos si el servidor repite siempre la misma página', async () => {
    const repeated = many(10);
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/cities')) return Response.json([]);
        if (url.includes('/categories')) return Response.json({ categories: [] });
        return Response.json(repeated);
      }),
    );
    const catalog = await new CmsApiClient({ baseUrl: 'https://cms.test/cms', pageSize: 10 }).fetchCatalog();
    expect(catalog.experiences).toHaveLength(10);
  });

  it('respeta el máximo de páginas', async () => {
    const { calls } = fakeCms(many(100));
    await new CmsApiClient({ baseUrl: 'https://cms.test/cms', pageSize: 10, maxPages: 2 }).fetchCatalog();
    expect(calls.filter((c) => c.url.includes('/experiences'))).toHaveLength(2);
  });

  it('quita barras finales de la URL base', async () => {
    const { calls } = fakeCms([]);
    await new CmsApiClient({ baseUrl: 'https://cms.test/cms///' }).fetchCatalog();
    expect(calls.every((c) => c.url.startsWith('https://cms.test/cms/api/catalog/'))).toBe(true);
  });

  it('envía el header de bypass de Vercel solo si hay secreto', async () => {
    const withSecret = fakeCms([]);
    await new CmsApiClient({ baseUrl: 'https://cms.test/cms', bypassSecret: 's3cr3t' }).fetchCatalog();
    expect(withSecret.calls.every((c) => c.headers['x-vercel-protection-bypass'] === 's3cr3t')).toBe(true);

    const withoutSecret = fakeCms([]);
    await new CmsApiClient({ baseUrl: 'https://cms.test/cms', bypassSecret: '' }).fetchCatalog();
    expect(withoutSecret.calls.every((c) => !('x-vercel-protection-bypass' in c.headers))).toBe(true);
  });

  it('falla con un mensaje claro si el CMS responde con error', async () => {
    fakeCms([], { failOn: '/cities' });
    await expect(new CmsApiClient({ baseUrl: 'https://cms.test/cms' }).fetchCatalog()).rejects.toThrow(
      /500.*cities/,
    );
  });

  it('el mensaje de error no incluye el secreto de bypass', async () => {
    fakeCms([], { failOn: '/cities' });
    const client = new CmsApiClient({ baseUrl: 'https://cms.test/cms', bypassSecret: 'TOP-SECRET' });
    await expect(client.fetchCatalog()).rejects.not.toThrow(/TOP-SECRET/);
  });

  describe('país', () => {
    it('pide ciudades y actividades filtradas por país', async () => {
      const { calls } = fakeCms(many(2));
      await new CmsApiClient({ baseUrl: 'https://cms.test/cms', country: 'BR' }).fetchCatalog();
      const cities = calls.find((c) => c.url.includes('/cities'))!;
      const experiences = calls.find((c) => c.url.includes('/experiences'))!;
      expect(new URL(cities.url).searchParams.get('country')).toBe('BR');
      expect(new URL(experiences.url).searchParams.get('country')).toBe('BR');
    });

    it('sin país no añade el filtro', async () => {
      const { calls } = fakeCms(many(1));
      await new CmsApiClient({ baseUrl: 'https://cms.test/cms' }).fetchCatalog();
      expect(calls.some((c) => c.url.includes('country='))).toBe(false);
    });

    it('las imágenes de destinos se piden con el código en minúsculas (domainSlug del CMS)', async () => {
      const { calls } = fakeCms([]);
      await new CmsApiClient({ baseUrl: 'https://cms.test/cms', country: 'BR' }).fetchCatalog();
      const visual = calls.find((c) => c.url.includes('/country-visual'))!;
      expect(new URL(visual.url).searchParams.get('country')).toBe('br');
    });
  });

  describe('imágenes de destinos (decorativas)', () => {
    it('las incluye en el catálogo', async () => {
      fakeCms(many(1));
      const catalog = await new CmsApiClient({ baseUrl: 'https://cms.test/cms', country: 'BR' }).fetchCatalog();
      expect(catalog.visual?.destinations[0].title).toBe('Cabo Frio');
    });

    it('si fallan, el catálogo se entrega igual y se avisa (no rompe el build)', async () => {
      fakeCms(many(1), { failOn: 'country-visual' });
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const catalog = await new CmsApiClient({ baseUrl: 'https://cms.test/cms', country: 'BR' }).fetchCatalog();
      expect(catalog.visual).toBeUndefined();
      expect(catalog.experiences).toHaveLength(1);
      expect(warn).toHaveBeenCalled();
      warn.mockRestore();
    });

    it('sin país no se piden', async () => {
      const { calls } = fakeCms(many(1));
      await new CmsApiClient({ baseUrl: 'https://cms.test/cms' }).fetchCatalog();
      expect(calls.some((c) => c.url.includes('country-visual'))).toBe(false);
    });
  });
});
