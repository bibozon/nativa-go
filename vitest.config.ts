import { defineConfig } from 'vitest/config';

/**
 * Pruebas unitarias del sitio. Solo cubren lógica pura (domain/ e infrastructure/):
 * no levantan Astro ni un navegador, por eso corren en milisegundos.
 */
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: 'node',
  },
});
