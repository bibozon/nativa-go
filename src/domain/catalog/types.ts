/**
 * DOMINIO DEL CATÁLOGO — los conceptos del negocio, escritos como el sitio los necesita.
 * Regla de capas: este directorio NO importa nada de infrastructure/, components/ ni pages/.
 */

export interface City {
  id: string;
  name: string;
  /** Slug propio del sitio (sin acentos), usado en las URLs: /destinos/cabo-frio/ */
  slug: string;
  activityCount: number;
  /** Foto del destino gestionada en el CMS. Si falta, la tarjeta usa su degradado de respaldo. */
  imageUrl?: string | null;
}

export interface Category {
  slug: string;
  label: string;
  emoji: string;
  /** Nombre de la foto de categoría en src/assets/categories (si existe). */
  photo?: string;
}

export interface Activity {
  id: string;
  /** Slug propio del sitio, usado en las URLs: /atividade/<slug>/ */
  slug: string;
  title: string;
  description: string;
  priceBRL: number;
  durationMinutes: number;
  capacity: number;
  image: string | null;
  category: Category;
  city: City;
  operatorName: string;
  /** true si es un dato de prueba del piloto (no real). */
  isSample: boolean;
}

export interface Catalog {
  source: 'cms' | 'snapshot';
  cities: City[];
  activities: Activity[];
  /** true si alguna actividad es de prueba: el sitio muestra aviso y se marca noindex. */
  hasSampleData: boolean;
}
