/**
 * ÚNICO lugar donde se construyen las URLs internas del sitio.
 * Si una ruta cambia (o se añade el prefijo de idioma, backlog G1), se edita aquí y no en cada componente.
 * Todas terminan en "/" (el sitio usa trailingSlash: 'always').
 */
export const ROUTES = {
  home: '/',
  listing: '/experiencias/',
  /** Sección de destinos dentro de la portada. */
  destinations: '/#destinos',
  /** Sección "Como funciona" dentro de la portada. */
  howItWorks: '/#como-funciona',
  /** Sección de categorías dentro de la portada. */
  categories: '/#categorias',
  city: (slug: string) => `/destinos/${slug}/`,
  category: (slug: string) => `/categorias/${slug}/`,
  activity: (slug: string) => `/atividade/${slug}/`,
} as const;
