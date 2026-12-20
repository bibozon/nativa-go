import type { Page } from '@playwright/test';

/** Recoge errores de consola y excepciones de la página para que la prueba falle si hay alguno. */
export function collectBrowserErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`excepción: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`consola: ${m.text()}`);
  });
  return errors;
}

/** Enlaces internos (misma ruta del sitio) de la página actual, sin hash ni duplicados. */
export async function internalLinks(page: Page): Promise<string[]> {
  const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => (a as HTMLAnchorElement).href));
  const origin = new URL(page.url()).origin;
  const paths = hrefs
    .filter((h) => h.startsWith(origin))
    .map((h) => new URL(h).pathname);
  return [...new Set(paths)];
}
