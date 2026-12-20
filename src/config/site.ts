import { ROUTES } from './routes';

/** Configuración del sitio. Datos, no lógica: la navegación se edita aquí. */
export const SITE = {
  name: 'NativaGo',
  locale: 'pt-BR',
  marketplaceUrl: (
    import.meta.env.PUBLIC_MARKETPLACE_URL ||
    'https://nativago-mvp-git-preview-auditoria-oct2026-nativago.vercel.app'
  ).replace(/\/+$/, ''),
  nav: [
    { label: 'Experiências', href: ROUTES.listing },
    { label: 'Destinos', href: ROUTES.destinations },
    { label: 'Como funciona', href: ROUTES.howItWorks },
  ],
} as const;

/** Actividades por página en el listado. */
export const LISTING_PAGE_SIZE = 24;

export const activityBookingUrl = (activityId: string) =>
  `${SITE.marketplaceUrl}/experiences/${activityId}`;
