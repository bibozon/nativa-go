import { describe, expect, it } from 'vitest';
import { ROUTES } from '../../src/config/routes';

describe('ROUTES', () => {
  it('construye las URLs dinámicas con barra final (el sitio usa trailingSlash)', () => {
    expect(ROUTES.city('cabo-frio')).toBe('/destinos/cabo-frio/');
    expect(ROUTES.category('praia')).toBe('/categorias/praia/');
    expect(ROUTES.activity('passeio-123456')).toBe('/atividade/passeio-123456/');
  });

  it('las rutas fijas empiezan por "/" (son internas)', () => {
    for (const path of [ROUTES.home, ROUTES.listing, ROUTES.destinations, ROUTES.categories, ROUTES.howItWorks]) {
      expect(path.startsWith('/')).toBe(true);
    }
  });

  it('las rutas de página terminan en "/"', () => {
    expect(ROUTES.listing.endsWith('/')).toBe(true);
    expect(ROUTES.home).toBe('/');
  });
});
