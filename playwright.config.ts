import { defineConfig, devices } from '@playwright/test';

/**
 * Prueba de humo con navegador real: construye el sitio, lo sirve y recorre lo esencial.
 * - Por defecto levanta `build + preview` en el puerto 4322.
 * - Con E2E_BASE_URL apunta a un sitio ya desplegado (ej. un Preview de Vercel) y no levanta nada.
 */
const externalUrl = process.env.E2E_BASE_URL;
const port = 4322;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: externalUrl ?? `http://localhost:${port}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'escritorio', use: { ...devices['Desktop Chrome'] } },
    { name: 'movil', use: { ...devices['Pixel 7'] } },
  ],
  webServer: externalUrl
    ? undefined
    : {
        command: `npm run build && npm run preview -- --port ${port} --ignore-lock`,
        url: `http://localhost:${port}`,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
});
