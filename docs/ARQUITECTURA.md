# Arquitectura del sitio público de NativaGo (Astro)

Guía para cualquier desarrollador que se incorpore. Objetivo: que cada pieza tenga **una sola razón para cambiar**, que se pueda reemplazar sin tocar el resto y que añadir un módulo nuevo sea un procedimiento conocido, no una exploración.

## 1. Qué es y qué no es

- Sitio **estático** en portugués (pt-BR) pensado para SEO: portada, destinos, listado y ficha de cada actividad.
- **No procesa reservas.** El botón "Reservar" lleva al Marketplace (`SITE.marketplaceUrl`).
- Lee el catálogo público del CMS **en el momento del build**. Si cambia el catálogo, hay que volver a construir (ver backlog F5: deploy hook).

## 2. Mapa de carpetas

```
src/
├── styles/          tokens.css (diseño) · base.css (utilidades globales) · global.css (punto de entrada)
├── config/          site.ts (nombre, navegación, URL del Marketplace) · routes.ts (TODAS las URLs internas) · content.ts (textos)
├── domain/          EL NEGOCIO. Tipos y reglas puras. No conoce el CMS ni Astro.
│   └── catalog/     types · repository (contrato) · format · slug · taxonomy
├── infrastructure/  EL MUNDO EXTERIOR. Implementa los contratos del dominio.
│   └── catalog/     cms-api-client · cms-types · cms-diagnostics · cms-mapper · cms-repository · snapshot-repository · index (composition root)
├── components/
│   ├── ui/          Piezas genéricas sin negocio: Button, Badge, Card, Section…
│   ├── layout/      Header, Footer, SampleDataBanner
│   └── features/    Piezas con negocio, una carpeta por módulo (ej. activity/, destination/)
├── layouts/         BaseLayout (SEO, estructura común)
├── pages/           Rutas. Solo COMPONEN módulos; no tienen lógica propia.
├── data/            catalog.snapshot.json (copia local de muestra)
└── assets/          Logos y fotos de categoría
tests/               Pruebas. Unitarias (Vitest) espejo de src/: tests/domain, tests/infrastructure, tests/helpers. De navegador (Playwright): tests/e2e
scripts/             Utilidades de línea de comandos: sync-catalogo.mjs · check-cms.ts (valida el CMS) · mock-cms.mjs (CMS simulado)
docs/                Esta guía y el backlog
legacy/              Primera versión del sitio, solo como referencia mientras se reconstruye por módulos. Borrar al terminar.
```

## 3. Regla de dependencias (la más importante)

```
pages ──▶ components/features ──▶ components/ui
  │              │
  └──────────────┴──▶ domain ◀── infrastructure
```

- `domain` **no importa** de ninguna otra capa.
- `infrastructure` importa de `domain` (para implementar sus contratos), nunca al revés.
- `components/ui` no importa de `domain`: son genéricos (un `Button` no sabe qué es una actividad).
- `components/features` sí usa tipos de `domain`, pero **nunca** de `infrastructure`.
- `pages` obtiene los datos con `getCatalog()` (único punto de entrada) y se los pasa a los componentes por props.

Si necesitas romper una de estas flechas, probablemente falta una abstracción: pregunta antes.

## 4. Principios SOLID aplicados (con ejemplos reales del código)

| Principio | Cómo se aplica aquí |
|---|---|
| **S** — Responsabilidad única | `cms-api-client` solo hace HTTP. `cms-mapper` solo traduce formas. `format.ts` solo formatea. `Button` solo pinta un botón. |
| **O** — Abierto/cerrado | Nueva categoría = una línea en `taxonomy.ts` (con su slug en portugués para la URL). Nueva ruta = una línea en `routes.ts`. Nuevo ítem de menú = una línea en `site.ts`. Nueva variante de botón = una entrada en el objeto `variants`. Nada de lo existente se reescribe. |
| **L** — Sustitución de Liskov | `CmsCatalogRepository` y `SnapshotCatalogRepository` son intercambiables: ambos cumplen `CatalogRepository.load()` y devuelven el mismo `Catalog`. |
| **I** — Segregación de interfaces | `CatalogRepository` tiene **un** método. Los componentes reciben solo los datos que usan (por props), no el catálogo entero. |
| **D** — Inversión de dependencias | Páginas y componentes dependen de la interfaz `CatalogRepository`/los tipos del dominio. Qué fuente se usa se decide en un solo lugar: `infrastructure/catalog/index.ts`. |

## 5. Diseño visual: tokens, no colores sueltos

- Todo color, fuente, radio y sombra vive en `styles/tokens.css` como variable semántica (`ink`, `brand`, `accent`, `surface`…).
- Los componentes usan clases de esos nombres (`text-ink`, `bg-brand`, `border-line`). **Prohibido** escribir colores hexadecimales o clases como `bg-slate-200` dentro de componentes.
- Cambiar la identidad visual del sitio = editar `tokens.css`.
- El guiño "tech" de la marca es la clase `label-mono` (etiqueta monoespaciada) y el brillo (`shadow-glow`) en hover. Se usan con moderación.
- `/guia-visual/` es el catálogo vivo de componentes. **Todo componente `ui/` nuevo se añade ahí.**

## 6. Convenciones

- **Código en inglés** (nombres de tipos, funciones, archivos); **textos que ve el usuario en portugués**; documentación interna en español.
- Un componente por archivo, nombre en PascalCase; módulos de dominio en kebab-case.
- **Las URLs internas se construyen solo con `ROUTES`** (`config/routes.ts`): nada de `` `/destinos/${slug}/` `` escrito a mano en componentes. Una ruta nueva = una línea ahí.
- Funciones puras en `domain/` y mappers; los efectos (red, entorno) solo en `infrastructure/`.
- Componentes `features/` reciben **datos ya listos** por props; no hacen `fetch` ni leen variables de entorno.
- Accesibilidad mínima obligatoria: contraste AA, `alt` en imágenes informativas, foco visible, respeto a `prefers-reduced-motion`.
- Los datos de prueba se detectan en el mapper (`isSample`); con ellos el sitio muestra aviso, pone `noindex` y `robots.txt` bloquea todo. Esto se quita solo cuando el catálogo es real.

## 7. Cómo añadir un módulo nuevo (receta)

Ejemplo: "tarjeta de destino".

1. **Dominio:** ¿necesita un tipo o regla nueva? Añádela en `domain/` (con su función pura).
2. **Componente:** crea `components/features/destination/DestinationCard.astro`. Reutiliza `ui/Card`, `ui/Badge`. Recibe `city: City` por props.
3. **Pruebas:** si añadiste lógica en `domain/` o `infrastructure/`, añade su prueba en `tests/` (ver sección 10).
4. **Guía visual:** añade el componente (con datos de ejemplo) a `pages/guia-visual.astro`.
5. **Página:** compón el módulo en la página que corresponda con datos de `getCatalog()`.
6. **Revisión:** captura de pantalla de escritorio y móvil → revisión visual → ajustes.
7. **Backlog:** marca el ítem como hecho.

Cada módulo se construye, se revisa y se corrige **por separado**.

## 8. Cómo añadir una fuente de datos

1. Crea `infrastructure/catalog/<nombre>-repository.ts` con `class X implements CatalogRepository`.
2. Reutiliza o escribe un mapper hacia los tipos de `domain/catalog/types.ts`.
3. Elígela en `infrastructure/catalog/index.ts`. No cambies páginas ni componentes.

## 9. Comandos y variables

```bash
npm install
npm run dev          # http://localhost:4321
npm run build        # genera dist/
npm run preview
npm run catalogo:sync   # refresca la copia local desde el CMS (requiere CMS_URL)
npm run test            # pruebas unitarias
npm run test:e2e        # prueba de humo en navegador (build + preview + Chromium; escritorio y móvil)
npm run test:e2e:cms    # la misma prueba, construyendo desde el CMS simulado (270 actividades)
npm run cms:check       # valida un CMS en vivo (CMS_URL, CMS_BYPASS_SECRET) sin construir nada
npm run cms:mock        # CMS simulado en http://localhost:4400/cms
npm run typecheck       # chequeo de tipos de .ts y .astro
npm run check           # typecheck + test (antes de entregar cambios)
```

| Variable | Para qué | Ejemplo |
|---|---|---|
| `CMS_URL` | CMS en vivo (termina en `/cms`). Vacía = copia local | `https://…/cms` |
| `CMS_COUNTRY` | País del catálogo (código ISO). El CMS es multi-país. Por defecto `BR` | `BR` |
| `CMS_BYPASS_SECRET` | Solo si el CMS está tras Vercel Deployment Protection | (secreto) |
| `SITE_URL` | Dominio definitivo (canonical, sitemap) | `https://nativago.com` |
| `PUBLIC_MARKETPLACE_URL` | Destino de los botones "Reservar" | `https://…` |

Nunca se suben secretos al repositorio.

## 10. Pruebas

**Qué se prueba y qué no.** Las pruebas unitarias cubren la lógica que decide cosas: `domain/` (formato, slugs, categorías, selectores) e `infrastructure/` (mapper del CMS, cliente HTTP, repositorios). Los componentes `.astro` no se prueban unitariamente: su cobertura son el chequeo de tipos, la guía visual y la prueba de humo con navegador.

**Reglas para escribir pruebas.**
- Una prueba por comportamiento, con el nombre en español describiendo la regla ("prioriza la misma ciudad…").
- Los datos se crean con `tests/helpers/builders.ts` (`makeActivity`, `makeExperience`…): cada prueba declara solo lo que le importa.
- Nada de red real: el cliente del CMS se prueba con un `fetch` simulado. Ninguna prueba lee variables de entorno ni secretos.
- Si arreglas un bug, primero escribe la prueba que lo reproduce.
- Los repositorios se prueban contra el contrato `CatalogRepository`: cualquier fuente nueva debe poder entrar en `tests/infrastructure/repositories.test.ts`.

**Antes de entregar cambios:** `npm run check` debe terminar sin errores.

### Prueba de humo con navegador (`tests/e2e/`)

Recorre lo que no puede romperse, en Chromium de escritorio y de móvil (Pixel 7): portada sin errores de consola, recorrido portada → destino → ficha → botón de reserva, filtro por categoría (con y sin JavaScript), barra de reserva móvil, SEO básico (título, descripción, canonical, idioma), `robots.txt`, sitemap, página 404 y que ningún enlace interno de las páginas principales esté roto.

- Los datos se **descubren desde la página** (primer destino, primera actividad): la misma prueba sirve con la copia local y con el CMS real.
- `npm run test:e2e` construye el sitio, lo sirve en el puerto 4322 y corre las pruebas. Primera vez en una máquina: `npx playwright install chromium`.
- Para probar un sitio ya desplegado (ej. un Preview de Vercel): `E2E_BASE_URL=https://... npm run test:e2e`.
- Si una prueba falla, se guarda un *trace* en `test-results/` (`npx playwright show-trace <archivo>`).
- Los archivos `*.spec.ts` son de Playwright y los `*.test.ts` de Vitest; no se mezclan.

## 11. Rutas del sitio

| Ruta | Página | Notas |
|---|---|---|
| `/` | Portada | Secciones con ancla: `#destinos`, `#categorias`, `#como-funciona` |
| `/experiencias/` · `/experiencias/2/` | Listado paginado | 24 por página |
| `/destinos/<ciudad>/` | Actividades de una ciudad | Filtro por categoría (en la misma página) |
| `/categorias/<categoria>/` · `/categorias/<categoria>/2/` | Actividades de una categoría | Paginada; el slug es el **portugués** de `taxonomy.ts` (`praia`, `natureza`…). Una categoría que el CMS traiga y `taxonomy.ts` no conozca usa el slug del CMS |
| `/atividade/<slug>/` | Ficha de actividad | CTA al Marketplace |
| `/guia-visual/` | Catálogo de componentes | Siempre `noindex` |
| `/404` · `/robots.txt` · `/sitemap-index.xml` | Sistema | |

Las páginas de destino y de categoría se generan **solo para lo que existe en el catálogo** (una categoría sin actividades no tiene página).

## 12. Integración con el CMS

**Qué se lee** (API pública del CMS, `GET {CMS_URL}/api/catalog/...`, forma verificada contra el código del CMS):

| Endpoint | Para qué | Si falla |
|---|---|---|
| `cities?country=BR` | Destinos | El build **falla** |
| `categories` | Catálogo de categorías | El build **falla** |
| `experiences?country=BR&limit=100&page=N` | Actividades (se recorren todas las páginas) | El build **falla** |
| `country-visual?country=br` | Fotos de los destinos (las gestiona el equipo en el CMS) | Solo un aviso: las tarjetas usan su degradado |

**Reglas que protegen al sitio de un CMS mal configurado**
- **Filtro por país obligatorio.** El CMS sirve varios países; sin `country` se mezclarían. `CMS_COUNTRY` (por defecto `BR`).
- **Diagnóstico antes de traducir** (`cms-diagnostics.ts`): 0 actividades o 0 ciudades = el build falla con un mensaje que dice qué revisar (mejor que publicar un sitio vacío). Avisos (no detienen): actividades cuya ciudad no está en la lista, ids repetidos, precios o duraciones inválidos, categorías sin traducción en `taxonomy.ts`.
- **Fotos:** si la actividad trae foto del CMS se usa; si no, la foto genérica de su categoría; si tampoco, emoji sobre degradado.
- **Datos de prueba:** operadores con "[PRUEBA]" o descripciones "dado fictício" activan el aviso naranja, `noindex` y `robots.txt` restrictivo.
- El CMS de Preview está tras Vercel Deployment Protection: hace falta `CMS_BYPASS_SECRET` (solo header `x-vercel-protection-bypass`; **no** enviar `x-vercel-set-bypass-cookie`, provoca un bucle de redirecciones — ver `diagnostico-nativago-2026-10.md`).

**Cómo verificar**
1. `CMS_URL=… CMS_BYPASS_SECRET=… npm run cms:check` → resumen (ciudades, actividades, fotos, categorías) y lista de problemas. Es lo primero que se corre antes de un build real.
2. `npm run test:e2e:cms` → construye el sitio desde el CMS simulado (270 actividades de Brasil + 5 de Colombia que deben quedar fuera) y corre la prueba de humo completa.
3. `npm run cms:mock` + `CMS_URL=http://localhost:4400/cms npm run dev` → desarrollar con datos realistas sin tocar el CMS. Con `MOCK_CMS_SECRET=x` el simulado exige el header de bypass, como un Preview protegido.

## 13. Publicar en Vercel (Preview)

El proyecto trae `vercel.json` (framework Astro, `npm install` + `npm run build`, salida `dist`) y `.vercelignore` (no sube `node_modules`, `legacy/`, `.preview/`, `tests/`, `docs/`).

Primera vez, desde la carpeta del sitio (no hace falta Git):

```bash
npx vercel login                 # se autoriza en el navegador
npx vercel --scope nativago      # Preview. NO usar --prod hasta decidirlo (backlog F4/F6)
```

Preguntas del asistente: *Set up and deploy* → Y · *scope* → nativago · *link to existing project* → **N** · nombre `nativago-sitio` · directorio `./` · no cambiar los ajustes detectados.

- Sin `CMS_URL` el sitio se construye con la copia local de muestra (aviso naranja, `noindex`). Para usar el CMS real: variables `CMS_URL`, `CMS_COUNTRY`, `CMS_BYPASS_SECRET` en el proyecto de Vercel (ver §9 y §12) y volver a desplegar.
- `SITE_URL` sin definir hace que canonical y sitemap apunten a `localhost`; está bien para un Preview, pero se define antes de publicar (backlog F4).
- Node en Vercel: 22.x o 24.x (Astro 7 pide ≥ 22.23.4).
- Un Preview queda protegido por *Vercel Authentication*: se ve estando con sesión en Vercel. No se desactiva sin decisión explícita del dueño.
