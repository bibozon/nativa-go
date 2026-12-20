# NativaGo — Sitio público (Astro)

Sitio estático en portugués (pt-BR) para SEO: portada, destinos, listado y ficha de cada actividad.
**No hace reservas**: los botones "Reservar" llevan al Marketplace (`PUBLIC_MARKETPLACE_URL`).

> **Empieza aquí:** `docs/ARQUITECTURA.md` (cómo está organizado y cómo añadir módulos) y `docs/BACKLOG.md` (qué falta y quién puede tomarlo).
> El sitio se reconstruye módulo por módulo; la primera versión está en `legacy/` solo como referencia.
> Revisión visual de componentes: `/guia-visual/`.

## Usar
    npm install
    npm run dev        # http://localhost:4321
    npm run build      # genera dist/ (HTML estático)
    npm run preview    # sirve dist/
    npm run test       # pruebas unitarias (Vitest, ~1 s)
    npm run test:e2e   # prueba de humo con navegador (primera vez: npx playwright install chromium)
    npm run test:e2e:cms  # lo mismo, construyendo el sitio desde un CMS simulado de 270 actividades
    npm run typecheck  # chequeo de tipos (astro check)
    npm run check      # typecheck + pruebas: correrlo antes de entregar cambios

## De dónde salen los datos
- Sin `CMS_URL`: usa `src/data/catalog.snapshot.json` (copia local de muestra).
- Con `CMS_URL` (termina en `/cms`): lee el catálogo en vivo del CMS durante el build. Si el CMS falla, **el build falla** (no se publica un catálogo viejo).
  Si el CMS está tras la protección de Vercel Preview, define también `CMS_BYPASS_SECRET`.
- El CMS es **multi-país**: el sitio pide solo `CMS_COUNTRY` (por defecto `BR`).
- Antes de construir contra un CMS real, valídalo: `CMS_URL=https://…/cms CMS_BYPASS_SECRET=… npm run cms:check` (muestra conteos y problemas, nunca imprime el secreto).
- Sin CMS a mano pero con datos realistas (270 actividades): `npm run cms:mock` y, en otra terminal, `CMS_URL=http://localhost:4400/cms npm run dev`.
- `npm run catalogo:sync` refresca la copia local desde el CMS.

Variables: ver `.env.example`.

## Datos de ejemplo
Si el catálogo trae actividades de prueba ("[PRUEBA]" / "dado fictício"), el sitio muestra un aviso naranja,
añade `noindex` a todas las páginas y `robots.txt` bloquea todo. Con datos reales eso desaparece solo.

## Pendiente antes de publicar
- Fotos reales de actividades y destinos (hoy: fotos de categoría genéricas y degradados).
- Dominio definitivo en `SITE_URL` (canonical y sitemap).
- Enlazar el sitio con el Marketplace (mismo dominio o subdominio) y decidir si las reservas siguen en el Marketplace.
