import { expect, test } from '@playwright/test';
import { collectBrowserErrors, internalLinks } from './helpers';

/**
 * PRUEBA DE HUMO: lo mínimo que no puede romperse. Los datos se descubren desde la propia
 * página (primer destino, primera actividad), así que funcionan con la copia local y con el CMS.
 */

test.describe('portada', () => {
  test('carga sin errores y muestra lo esencial', async ({ page }, info) => {
    const errors = collectBrowserErrors(page);
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    // Escritorio: enlaces en línea. Móvil: botón de menú (ver "menú de navegación").
    if (info.project.name === 'escritorio') {
      await expect(page.getByRole('navigation', { name: 'Principal', exact: true })).toBeVisible();
    } else {
      await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeVisible();
    }
    await expect(page.locator('a[href*="/destinos/"]').first()).toBeVisible();
    await expect(page.locator('a[href*="/atividade/"]').first()).toBeVisible();
    await expect(page.locator('footer')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('el ancla "Como funciona" existe', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#como-funciona')).toHaveCount(1);
  });
});

test.describe('menú de navegación', () => {
  test('móvil: el botón abre y cierra el menú con los enlaces del sitio', async ({ page }, info) => {
    test.skip(info.project.name !== 'movil', 'El menú plegable es solo para pantallas pequeñas.');
    await page.goto('/');
    const button = page.getByRole('button', { name: /menu/i });
    const menu = page.getByRole('navigation', { name: 'Menu principal' });

    await expect(menu).toBeHidden();
    await expect(button).toHaveAttribute('aria-expanded', 'false');

    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(menu.getByRole('link', { name: 'Experiências' })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Destinos' })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Como funciona' })).toBeVisible();

    await button.click();
    await expect(menu).toBeHidden();
  });

  test('móvil: Escape cierra el menú y devuelve el foco al botón', async ({ page }, info) => {
    test.skip(info.project.name !== 'movil', 'El menú plegable es solo para pantallas pequeñas.');
    await page.goto('/');
    const button = page.getByRole('button', { name: /menu/i });
    await button.click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('navigation', { name: 'Menu principal' })).toBeHidden();
    await expect(button).toBeFocused();
  });

  test('móvil: elegir un enlace navega y deja el menú cerrado', async ({ page }, info) => {
    test.skip(info.project.name !== 'movil', 'El menú plegable es solo para pantallas pequeñas.');
    await page.goto('/');
    await page.getByRole('button', { name: /menu/i }).click();
    await page.getByRole('navigation', { name: 'Menu principal' }).getByRole('link', { name: 'Experiências' }).click();
    await expect(page).toHaveURL(/\/experiencias\/$/);
    await expect(page.getByRole('navigation', { name: 'Menu principal' })).toBeHidden();
  });

  test('escritorio: no hay botón de menú, los enlaces están en línea', async ({ page }, info) => {
    test.skip(info.project.name !== 'escritorio', 'Solo aplica a pantallas grandes.');
    await page.goto('/');
    await expect(page.getByRole('button', { name: /menu/i })).toBeHidden();
    await expect(page.getByRole('navigation', { name: 'Principal', exact: true }).getByRole('link')).toHaveCount(3);
  });

  test('sin JavaScript los enlaces siguen visibles en móvil (no hay botón)', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 800 } });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.getByRole('button', { name: /menu/i })).toBeHidden();
    await expect(page.getByRole('navigation', { name: 'Menu principal' }).getByRole('link', { name: 'Destinos' })).toBeVisible();
    await context.close();
  });
});

test.describe('recorrido del visitante', () => {
  test('portada → destino → actividad → botón de reserva', async ({ page }) => {
    const errors = collectBrowserErrors(page);
    await page.goto('/');

    await page.locator('a[href*="/destinos/"]').first().click();
    await expect(page).toHaveURL(/\/destinos\/[^/]+\/$/);
    await expect(page.locator('h1')).toBeVisible();

    await page.locator('a[href*="/atividade/"]').first().click();
    await expect(page).toHaveURL(/\/atividade\/[^/]+\/$/);
    await expect(page.locator('h1')).toBeVisible();

    const booking = page.locator('a[href*="/experiences/"]').first();
    await expect(booking).toHaveAttribute('href', /\/experiences\/.+/);
    expect(errors).toEqual([]);
  });
});

test.describe('categorías', () => {
  test('una tarjeta de categoría de la portada lleva a su página con solo esas actividades', async ({ page }) => {
    const errors = collectBrowserErrors(page);
    await page.goto('/');
    const card = page.locator('#categorias a[href*="/categorias/"]').first();
    const slug = (await card.getAttribute('href'))!.split('/').filter(Boolean).pop()!;
    const announced = Number((await card.getAttribute('aria-label'))!.match(/(\d+)/)![1]);

    await card.click();
    await expect(page).toHaveURL(new RegExp(`/categorias/${slug}/$`));
    await expect(page.locator('h1')).toBeVisible();

    const categories = await page.locator('[data-category]').evaluateAll((els) =>
      els.map((e) => (e as HTMLElement).dataset.category),
    );
    expect(categories.length).toBeGreaterThan(0);
    expect(new Set(categories)).toEqual(new Set([slug]));
    expect(categories.length).toBe(Math.min(announced, 24)); // el conteo de la tarjeta coincide con la página (24 por página)

    // La navegación entre categorías marca la actual y ofrece las demás.
    const links = page.getByRole('navigation', { name: 'Explorar por categoria' });
    await expect(links.locator('a[aria-current="page"]')).toHaveCount(1);
    expect(await links.locator('a').count()).toBeGreaterThan(1);
    expect(errors).toEqual([]);
  });

  test('desde una categoría se puede pasar a otra', async ({ page }) => {
    await page.goto('/');
    await page.locator('#categorias a[href*="/categorias/"]').first().click();
    const first = page.url();
    await page.getByRole('navigation', { name: 'Explorar por categoria' }).locator('a:not([aria-current])').first().click();
    await expect(page).toHaveURL(/\/categorias\/[^/]+\/$/);
    expect(page.url()).not.toBe(first);
  });
});

test.describe('listado', () => {
  test('/experiencias/ muestra tarjetas', async ({ page }) => {
    await page.goto('/experiencias/');
    await expect(page.locator('a[href*="/atividade/"]').first()).toBeVisible();
  });

  test('si hay más de una página, la paginación funciona (siguiente, anterior, sin repetir)', async ({ page }) => {
    await page.goto('/experiencias/');
    const pagination = page.getByRole('navigation', { name: 'Paginação' });
    test.skip((await pagination.count()) === 0, 'El catálogo cabe en una sola página.');

    const firstPage = await page.locator('article a[href*="/atividade/"]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).pathname));
    await pagination.getByRole('link', { name: /Próxima/ }).click();
    await expect(page).toHaveURL(/\/experiencias\/2\/$/);
    const secondPage = await page.locator('article a[href*="/atividade/"]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).pathname));
    expect(secondPage.length).toBeGreaterThan(0);
    expect(secondPage.filter((p) => firstPage.includes(p))).toEqual([]);

    await page.getByRole('navigation', { name: 'Paginação' }).getByRole('link', { name: /Anterior/ }).click();
    await expect(page).toHaveURL(/\/experiencias\/$/);
  });
});

test.describe('datos del CMS', () => {
  test('el catálogo no mezcla países: no aparecen ciudades de otros países', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Santa Marta')).toHaveCount(0);
  });

  test('si el CMS trae foto del destino, la tarjeta la muestra', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('#destinos a[data-has-photo]');
    test.skip((await cards.count()) === 0, 'Este catálogo no trae fotos de destino (copia local).');
    await expect(cards.first().locator('img.destination__photo')).toHaveAttribute('src', /^https?:\/\//);
  });

  test('si el CMS trae foto de la actividad, la ficha la usa', async ({ page }) => {
    await page.goto('/experiencias/');
    const withPhoto = page.locator('article img[src^="http"]').first();
    test.skip((await withPhoto.count()) === 0, 'Ninguna actividad trae foto propia (copia local).');
    await expect(withPhoto).toBeVisible();
  });
});

test.describe('filtro por categoría (mejora progresiva)', () => {
  test('con JavaScript, filtrar deja visibles solo las de esa categoría', async ({ page }) => {
    await page.goto('/');
    await page.locator('a[href*="/destinos/"]').first().click();

    const chips = page.locator('[data-filter] button[data-value]');
    test.skip((await chips.count()) < 3, 'Este destino tiene una sola categoría: no hay filtro que probar.');

    const cards = page.locator('[data-category]');
    const total = await cards.count();
    await chips.nth(1).click();

    const visible = await cards.evaluateAll((els) => els.filter((e) => !(e as HTMLElement).hidden).length);
    expect(visible).toBeGreaterThan(0);
    expect(visible).toBeLessThan(total);
    await expect(page.locator('[data-filter-status]')).toContainText(/atividades?/);

    await chips.nth(0).click(); // "Todas"
    const all = await cards.evaluateAll((els) => els.filter((e) => !(e as HTMLElement).hidden).length);
    expect(all).toBe(total);
  });

  test('sin JavaScript se ven todas las actividades', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/');
    await page.locator('a[href*="/destinos/"]').first().click();
    const cards = page.locator('[data-category]');
    const total = await cards.count();
    const visible = await cards.evaluateAll((els) => els.filter((e) => !(e as HTMLElement).hidden).length);
    expect(visible).toBe(total);
    await context.close();
  });
});

test.describe('barra de reserva móvil', () => {
  test('aparece en móvil mientras el panel de reserva no se ve', async ({ page }, info) => {
    test.skip(info.project.name !== 'movil', 'Solo aplica a pantallas pequeñas.');
    await page.goto('/');
    await page.locator('a[href*="/atividade/"]').first().click();
    const bar = page.locator('[data-booking-bar]');
    await expect(bar).toHaveAttribute('aria-hidden', 'false');
  });

  test('no existe en escritorio', async ({ page }, info) => {
    test.skip(info.project.name !== 'escritorio', 'Solo aplica a pantallas grandes.');
    await page.goto('/');
    await page.locator('a[href*="/atividade/"]').first().click();
    await expect(page.locator('[data-booking-bar]')).toBeHidden();
  });

  test('sin JavaScript queda oculta', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 800 } });
    const page = await context.newPage();
    await page.goto('/');
    await page.locator('a[href*="/atividade/"]').first().click();
    await expect(page.locator('[data-booking-bar]')).toHaveAttribute('aria-hidden', 'true');
    await context.close();
  });
});

test.describe('SEO básico', () => {
  for (const path of ['/', '/experiencias/']) {
    test(`${path} tiene título, descripción, canonical e idioma`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveTitle(/.+/);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{20,}/);
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
      await expect(page.locator('html')).toHaveAttribute('lang', /pt/i);
    });
  }

  test('robots.txt y sitemap responden', async ({ request }) => {
    expect((await request.get('/robots.txt')).status()).toBe(200);
    expect((await request.get('/sitemap-index.xml')).status()).toBe(200);
  });
});

test.describe('página 404', () => {
  test('una ruta inexistente devuelve 404 con un mensaje útil', async ({ page }) => {
    const response = await page.goto('/esta-pagina-no-existe/');
    expect(response?.status()).toBe(404);
    await expect(page.locator('h1')).toContainText(/não encontramos/i);
    await expect(page.locator('a[href="/"]').first()).toBeVisible();
  });
});

test.describe('enlaces internos', () => {
  test('ningún enlace interno de las páginas principales está roto', async ({ page, request }) => {
    const toVisit = new Set<string>();
    for (const start of ['/', '/experiencias/']) {
      await page.goto(start);
      (await internalLinks(page)).forEach((p) => toVisit.add(p));
    }
    // Una página de destino, una ficha y una categoría, descubiertas desde los enlaces recogidos.
    const destination = [...toVisit].find((p) => p.startsWith('/destinos/'));
    const activity = [...toVisit].find((p) => p.startsWith('/atividade/'));
    const category = [...toVisit].find((p) => p.startsWith('/categorias/'));
    for (const p of [destination, activity, category]) {
      if (!p) continue;
      await page.goto(p);
      (await internalLinks(page)).forEach((l) => toVisit.add(l));
    }

    const broken: string[] = [];
    for (const path of toVisit) {
      if (path.startsWith('/guia-visual')) continue; // la guía tiene enlaces de demostración
      const res = await request.get(path);
      if (res.status() >= 400) broken.push(`${res.status()} ${path}`);
    }
    expect(broken).toEqual([]);
  });
});
