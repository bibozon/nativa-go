import type { Category } from './types';

/**
 * Las categorías del CMS vienen en español; el sitio las muestra (y las usa en sus URLs) en portugués.
 * La clave es el slug del CMS; el `slug` del valor es el del sitio: /categorias/<slug>/.
 * Para soportar una categoría nueva basta añadir una línea aquí.
 * Si el CMS trae una categoría desconocida, se muestra con el nombre y el slug del CMS (ver toCategory).
 */
export const CATEGORY_TAXONOMY: Record<string, Category> = {
  aventura: { slug: 'aventura', label: 'Aventura', emoji: '🧗', photo: 'aventura' },
  bienestar: { slug: 'bem-estar', label: 'Bem-estar', emoji: '🧘', photo: 'bienestar' },
  buceo: { slug: 'mergulho', label: 'Mergulho', emoji: '🤿', photo: 'deportes' },
  cultura: { slug: 'cultura', label: 'Cultura', emoji: '🎭', photo: 'cultura' },
  gastronomia: { slug: 'gastronomia', label: 'Gastronomia', emoji: '🍽️', photo: 'gastronomia' },
  naturaleza: { slug: 'natureza', label: 'Natureza', emoji: '🌿', photo: 'naturaleza' },
  'paseos-barco': { slug: 'passeios-de-barco', label: 'Passeios de barco', emoji: '⛵' },
  playa: { slug: 'praia', label: 'Praia', emoji: '🏖️', photo: 'playa' },
  senderismo: { slug: 'trilhas', label: 'Trilhas', emoji: '🥾', photo: 'ecoturismo' },
};

export function toCategory(cmsSlug: string, cmsName: string): Category {
  return CATEGORY_TAXONOMY[cmsSlug] ?? { slug: cmsSlug, label: cmsName, emoji: '✨' };
}
