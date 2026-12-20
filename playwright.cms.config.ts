import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/**
 * Prueba de INTEGRACIÓN con el CMS: levanta el CMS simulado (scripts/mock-cms.mjs, 270 actividades de Brasil
 * + 5 de Colombia), construye el sitio leyendo de él (CMS_URL) y corre la misma prueba de humo.
 * Comprueba el camino real: cliente HTTP → diagnóstico → mapper → páginas, a escala de Preview.
 */
const cmsPort = 4400;
const sitePort = 4323;

export default defineConfig({
  ...base,
  use: { ...base.use, baseURL: `http://localhost:${sitePort}` },
  webServer: [
    {
      command: 'node scripts/mock-cms.mjs',
      url: `http://localhost:${cmsPort}/cms/api/catalog/categories`,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `npm run build && npm run preview -- --port ${sitePort} --ignore-lock`,
      url: `http://localhost:${sitePort}`,
      env: { CMS_URL: `http://localhost:${cmsPort}/cms` },
      reuseExistingServer: false,
      timeout: 240_000,
    },
  ],
});
