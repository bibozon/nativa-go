import type { CmsCatalog, CmsCategory, CmsCity, CmsCountryVisual, CmsExperience } from './cms-types';

export interface CmsApiClientOptions {
  /** URL del CMS, terminada en /cms (ej: https://cms.ejemplo.com/cms). */
  baseUrl: string;
  /**
   * País cuyo catálogo se lee, código ISO (ej: "BR"). El CMS es multi-país: sin este filtro
   * mezclaría ciudades y actividades de todos los países.
   */
  country?: string;
  /** Secreto de bypass de Vercel Deployment Protection (solo para Previews protegidos). */
  bypassSecret?: string;
  pageSize?: number;
  maxPages?: number;
  timeoutMs?: number;
}

type Query = Record<string, string | number | undefined>;

/** Única responsabilidad: hablar HTTP con el CMS y devolver sus datos crudos. */
export class CmsApiClient {
  private readonly baseUrl: string;
  private readonly country?: string;
  private readonly bypassSecret?: string;
  private readonly pageSize: number;
  private readonly maxPages: number;
  private readonly timeoutMs: number;

  constructor(options: CmsApiClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.country = options.country?.trim() || undefined;
    this.bypassSecret = options.bypassSecret || undefined;
    this.pageSize = options.pageSize ?? 100;
    this.maxPages = options.maxPages ?? 50;
    this.timeoutMs = options.timeoutMs ?? 20_000;
  }

  async fetchCatalog(): Promise<CmsCatalog> {
    const [cities, categoriesResponse, experiences, visual] = await Promise.all([
      this.getJson<CmsCity[]>('cities', { country: this.country }),
      this.getJson<{ categories: CmsCategory[] }>('categories'),
      this.fetchAllExperiences(),
      this.fetchVisual(),
    ]);
    return { cities, categories: categoriesResponse.categories, experiences, visual };
  }

  private async fetchAllExperiences(): Promise<CmsExperience[]> {
    const seen = new Set<string>();
    const all: CmsExperience[] = [];
    for (let page = 1; page <= this.maxPages; page++) {
      const batch = await this.getJson<CmsExperience[]>('experiences', {
        country: this.country,
        limit: this.pageSize,
        page,
      });
      const fresh = batch.filter((e) => !seen.has(e.id));
      fresh.forEach((e) => seen.add(e.id));
      all.push(...fresh);
      if (batch.length < this.pageSize || fresh.length === 0) break;
    }
    return all;
  }

  /** Las imágenes de destinos son decorativas: si fallan, el sitio sale con sus degradados de respaldo. */
  private async fetchVisual(): Promise<CmsCountryVisual | undefined> {
    if (!this.country) return undefined;
    try {
      // El CMS identifica el país por su "domainSlug" (el código en minúsculas: "br").
      return await this.getJson<CmsCountryVisual>('country-visual', { country: this.country.toLowerCase() });
    } catch (error) {
      console.warn(`[cms] No se pudieron leer las imágenes de destinos (se usan los respaldos): ${(error as Error).message}`);
      return undefined;
    }
  }

  private async getJson<T>(path: string, query: Query = {}): Promise<T> {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) params.set(key, String(value));
    }
    const qs = params.toString();
    const headers: Record<string, string> = { accept: 'application/json' };
    if (this.bypassSecret) headers['x-vercel-protection-bypass'] = this.bypassSecret;
    const res = await fetch(`${this.baseUrl}/api/catalog/${path}${qs ? `?${qs}` : ''}`, {
      headers,
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    if (!res.ok) throw new Error(`El CMS respondió ${res.status} en /api/catalog/${path}`);
    return (await res.json()) as T;
  }
}
