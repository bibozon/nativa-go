/** Forma "cruda" de lo que devuelve la API pública del CMS (/cms/api/catalog/*). */

export interface CmsCity {
  id: string;
  name: string;
  slug: string;
  experienceCount?: number;
}

export interface CmsCategory {
  id: string;
  name: string;
  slug: string;
}

export interface CmsExperience {
  id: string;
  title: string;
  description: string | null;
  price: number;
  durationMinutes: number;
  capacity: number;
  image: string | null;
  category: { name: string; slug: string };
  city: { id?: string; name: string; slug?: string };
  operator?: { name?: string | null } | null;
}

/** Imágenes que el equipo gestiona en el CMS por país (/api/catalog/country-visual). Solo se usa `destinations`. */
export interface CmsCountryVisual {
  hero: { imageUrl: string; title: string }[];
  photoSlider: { imageUrl: string; title: string; subtitle: string }[];
  /** `title` es el nombre de la ciudad. */
  destinations: { imageUrl: string; title: string; emoji: string }[];
}

export interface CmsCatalog {
  cities: CmsCity[];
  categories: CmsCategory[];
  experiences: CmsExperience[];
  /** Ausente si el CMS no pudo darlas: son decorativas y no deben impedir el build. */
  visual?: CmsCountryVisual;
}
