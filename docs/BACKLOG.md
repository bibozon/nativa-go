# Backlog maestro — NativaGo

Documento vivo para planificar y asignar trabajo, incluido el de desarrolladores humanos que se incorporen por fase. Cada ítem es **independiente y entregable**.

**Cómo leerlo**
- **Perfil**: quién puede tomarlo — `FE` frontend · `BE` backend · `DO` devops · `QA` pruebas · `UX` diseño · `CO` contenido/negocio.
- **Tamaño**: S (≤ ½ día) · M (1–2 días) · L (3–5 días).
- **Estado**: ✅ hecho · 🔄 en curso · ⬜ pendiente · ⛔ bloqueado.
- **Prioridad**: P0 imprescindible para el piloto · P1 importante · P2 mejora.

Lectura previa para quien tome ítems del sitio Astro: `docs/ARQUITECTURA.md`.

---

## Parte 1 — Plataforma (CMS + Marketplace): camino a producción

| ID | Ítem | Perfil | Tam. | Prio. | Estado | Criterio de aceptación / notas |
|---|---|---|---|---|---|---|
| P1 | Definir `CMS_ORDERS_API_KEY` con el **mismo valor** en el Preview del CMS y del Marketplace | DO | S | P0 | ⬜ | El listado de reservas por correo responde 401 sin llave y funciona con ella. "Mis reservas" sigue cargando. Lo configura el dueño del proyecto en Vercel. |
| P2 | Actualizar el runbook con el límite de check-in (2 h antes) y la protección del listado por correo | BE | S | P0 | ⬜ | `runbook-paso-a-produccion.md` refleja ambos cambios. |
| P3 | Quitar los correos duplicados del Marketplace (`sendBookingEmails` en el flujo de checkout con CMS) | BE | S | P0 | ⬜ | Una reserva genera **un** solo correo (el de la cola de notificaciones del CMS). |
| P4 | Probar panel del operador y check-in por QR desde un celular | QA | S | P0 | ⬜ | Con reserva dentro de las 2 h previas: check-in OK. Fuera de ventana: mensaje claro. Documentar resultado. |
| P5 | Comprar dominio y hosting definitivos | CO | S | P0 | ⬜ | Dominio apuntando a Vercel. Bloquea P6, P8 y F4. |
| P6 | Verificar el dominio en Resend y definir `EMAIL_FROM` | DO | S | P0 | ⛔ P5 | Un correo llega a una dirección distinta de la del dueño de la cuenta. |
| P7 | Aplicar migraciones pendientes a Neon (rama `nativago`) **con respaldo previo** | BE | M | P0 | ⬜ | Respaldo verificado; migración `20261121000000_booking_events_and_notification_outbox` aplicada. |
| P8 | Cargar variables de Producción (`RESEND_API_KEY`, `EMAIL_FROM`, `MVP_PUBLIC_URL`, `CRON_SECRET`, `CMS_ORDERS_API_KEY`…) | DO | S | P0 | ⛔ P5 | Lista del runbook completa; ningún secreto en el repo. |
| P9 | Fusionar a producción: primero CMS, luego Marketplace | DO | M | P0 | ⛔ P7, P8 | Humo en producción: reserva de prueba, confirmación, correo, check-in. |
| P10 | Quitar `prisma db push` y el seed del build del Marketplace | BE | S | P0 | ⬜ | Build de producción no modifica la base ni siembra datos. |
| P11 | Rotar la clave de Resend y la contraseña de Neon que se mostraron en pantalla durante las pruebas | DO | S | P0 | ⬜ | Claves nuevas cargadas en Vercel; las anteriores revocadas. |
| P12 | Verificar el cron de reintentos de notificaciones en Producción | DO | S | P1 | ⛔ P9 | El cron corre y reprocesa avisos fallidos (solo corre en Production). |

---

## Parte 2 — Sitio público (Astro)

### Épica A — Base técnica
| ID | Ítem | Perfil | Tam. | Prio. | Estado | Notas |
|---|---|---|---|---|---|---|
| A1 | Tokens de diseño, estilos base y componentes `ui/` (Button, Badge, Card, Section) | FE | M | P0 | ✅ | Ver `/guia-visual/`. |
| A2 | Capas de dominio e infraestructura del catálogo (repositorio, cliente CMS, mapper) | FE | M | P0 | ✅ | Ver `ARQUITECTURA.md` §3–4. |
| A3 | Layout base: Header, Footer, aviso de datos de ejemplo, SEO base | FE | S | P0 | ✅ | |

### Épica B — Módulos de página (se construyen y revisan de a uno)
| ID | Ítem | Perfil | Tam. | Prio. | Estado | Criterio de aceptación |
|---|---|---|---|---|---|---|
| B1 | **Hero** de portada (título, subtítulo, 2 botones, contadores) | FE · UX | M | P0 | ✅ | Revisado en escritorio y móvil; sin impacto visual negativo; título legible sobre el fondo. |
| B2 | **Destinos**: `DestinationCard` + sección en portada | FE | S | P0 | ✅ | Una tarjeta por ciudad con conteo; enlaza a `/destinos/<slug>/`. |
| B3 | **ActivityCard** + sección "Experiências em destaque" | FE | M | P0 | ✅ | Foto, categoría, ciudad, duración, precio BRL, etiqueta "Reserva grátis". |
| B4 | **Listado** `/experiencias/` paginado (24 por página) | FE | M | P0 | ✅ | Paginación con enlaces rastreables; `rel` prev/next. |
| B5 | **Página de destino** `/destinos/<ciudad>/` con filtro por categoría | FE | M | P0 | ✅ | Filtro con mejora progresiva (sin JS se ven todas). |
| B6 | **Ficha de actividad** `/atividade/<slug>/` | FE | L | P0 | ✅ | Datos clave, descripción, CTA a Marketplace, relacionadas. |
| B7 | Secciones "Categorias" y "Como funciona" | FE | S | P1 | ✅ | |
| B8 | Buscador (ciudad / categoría / fecha) | FE | L | P2 | ⬜ | Requiere decidir si es búsqueda en cliente o salto al Marketplace. |
| B9 | Barra de reserva fija en móvil en la ficha (hoy el botón "Reservar" queda bajo la descripción) | FE · UX | S | P1 | ✅ | Barra inferior con precio + botón visible al hacer scroll; no tapar contenido. |
| B10 | Páginas de categoría (`/categorias/<slug>/`, paginadas) y tarjetas de "Categorias" de la portada ahora enlazan a ellas | FE | M | P2 | ✅ | Slugs de URL en portugués (`/categorias/praia/`). Navegación entre categorías (`CategoryLinks`). Incluidas en el sitemap. Ver `ARQUITECTURA.md` §11. |
| B11 | **Menú móvil** del encabezado | FE · UX | M | P0 | ✅ | Hallazgo de la prueba E2. Botón con `aria-expanded`/`aria-controls`, cierra con Esc (devuelve el foco), cierra al elegir un enlace, botón de 44 px. Sin JavaScript los enlaces quedan visibles en una segunda fila. Cubierto por 5 pruebas en `tests/e2e/smoke.spec.ts`. |
| B12 | Redirecciones si una categoría cambia de slug (ej. al renombrar en `taxonomy.ts`) | FE | S | P2 | ⬜ | Cambiar un slug de `taxonomy.ts` rompe la URL ya indexada. Mientras el sitio no esté publicado no importa; antes del lanzamiento fijar los slugs, y después usar `redirects` de Astro. |
| B13 | Usar `hero` y `photoSlider` de `country-visual` (ya expuestos por el CMS) en la portada | FE | M | P2 | ⬜ | Hoy solo se usan las fotos de `destinations`. Decidir con el dueño del producto si el hero de la portada pasa a mostrar fotos del CMS (cuidando el impacto visual: referencia GetYourGuide/Airbnb). |

### Épica C — Contenido y datos
| ID | Ítem | Perfil | Tam. | Prio. | Estado | Notas |
|---|---|---|---|---|---|---|
| C1 | Fotos reales de actividades y destinos (hoy hay fotos genéricas por categoría) | CO · UX | M | P0 | ⬜ | Decisión: dónde se alojan (CMS) y tamaños. **La calidad de las fotos es lo que más pesa en el impacto visual** (referencia: GetYourGuide, Airbnb, Civitatis). |
| C2 | Soportar imágenes reales del CMS en `ActivityCard` y en las tarjetas de destino | FE | M | P0 | ✅ | Versión básica: `<img>` con la URL del CMS (actividades y destinos), con respaldo en cascada. Optimización (tamaños/WebP): ver C5. |
| C5 | Optimizar las fotos remotas del CMS (tamaños responsivos, WebP, `srcset`) | FE | M | P1 | ⬜ | Hoy se sirven tal como están en el CMS. Requiere decidir dónde se alojan (C1) y activar `image.domains` de Astro. |
| C3 | Revisión de todos los textos por hablante nativo de portugués | CO | M | P1 | ⬜ | |
| C4 | CMS: campos de descripción corta, galería y slug propio | BE | M | P2 | ⬜ | Hoy el slug se deriva del título + sufijo del id. |

### Épica D — SEO y rendimiento
| ID | Ítem | Perfil | Tam. | Prio. | Estado | Notas |
|---|---|---|---|---|---|---|
| D1 | Datos estructurados JSON-LD (TouristAttraction / Offer) **solo con datos reales** | FE | M | P1 | ⛔ C1 | No publicar con datos de prueba. |
| D2 | Imágenes Open Graph por actividad | FE | M | P2 | ⬜ | |
| D3 | Presupuesto de rendimiento (Lighthouse ≥ 90 en móvil) | QA | S | P1 | ⬜ | Medir también el Marketplace actual para comparar. |
| D4 | Metadatos y sitemap con `hreflang` si se añaden idiomas | FE | S | P2 | ⛔ G1 | |

### Épica E — Calidad y automatización
| ID | Ítem | Perfil | Tam. | Prio. | Estado | Notas |
|---|---|---|---|---|---|---|
| E1 | Pruebas unitarias del dominio y del mapper (Vitest) | QA · FE | M | P1 | ✅ | 100 pruebas: slug, formato, taxonomía (slugs únicos y válidos para URL), rutas, selectores, ventana de paginación, mapper (incluye fotos de destino), diagnóstico del CMS, cliente HTTP (país, paginación, bypass, errores) y contrato de repositorios. Ver `docs/ARQUITECTURA.md` §10. |
| E2 | Prueba de humo con Playwright (portada, destino, ficha, 404) | QA | M | P1 | ✅ | 44 casos con el CMS simulado (escritorio + móvil): recorrido, categorías, filtro con/sin JS, barra móvil, menú móvil, SEO básico, 404, enlaces internos. `npm run test:e2e`. Ver `ARQUITECTURA.md` §10. Su primer hallazgo (B11) ya está corregido. |
| E3 | Integración continua: build + pruebas en cada PR | DO | S | P1 | ⛔ F1 | Pasos: `npm ci` → `npm run check` → `npx playwright install --with-deps chromium` → `npm run test:e2e`. Requiere el repositorio Git (F1). |
| E4 | Chequeo de tipos (`astro check`) | FE | S | P1 | ✅ | `npm run typecheck`: 0 errores. Encontró un error real en `Button` (no aceptaba `tabindex`), ya corregido. |
| E6 | ESLint + Prettier (estilo y reglas de calidad) | FE | S | P2 | ⬜ | Desglosado de E4. Definir reglas con el equipo antes de activarlas. |
| E7 | Revisar `npm audit` (4 vulnerabilidades moderadas) | FE · DO | S | P1 | ⬜ | Vienen de `astro → svgo → css-what`: es una dependencia interna de Astro que se usa durante el build, no código que escribimos nosotros. Actualizar Astro cuando publique la corrección; revisar con cada actualización. |
| E5 | Auditoría de accesibilidad automatizada (axe) | QA | S | P2 | ⬜ | |

### Épica F — Despliegue
| ID | Ítem | Perfil | Tam. | Prio. | Estado | Notas |
|---|---|---|---|---|---|---|
| F1 | Crear repositorio Git del sitio | DO | S | P0 | ⬜ | Hoy es una carpeta sin Git, a pedido del dueño. |
| F2 | Proyecto en Vercel + variables (`CMS_URL`, `CMS_COUNTRY`, `CMS_BYPASS_SECRET`, `SITE_URL`, `PUBLIC_MARKETPLACE_URL`) | DO | S | P0 | ⬜ | Antes: `npm run cms:check` contra el CMS real de Preview (necesita el secreto de bypass; ver F6). |
| F6 | **Verificar en vivo el sitio contra el CMS real de Preview** | DO · FE | S | P0 | ⬜ | Correr `npm run cms:check` y un `npm run build` con `CMS_URL`/`CMS_BYPASS_SECRET` reales desde una máquina que tenga el secreto. Hasta ahora solo se probó contra el CMS simulado (la conexión de Vercel de esta sesión ya no ve el proyecto del CMS). |
| F3 | Decidir integración con el Marketplace (mismo dominio por rewrites vs subdominio) | DO · BE | M | P1 | ⬜ | Afecta canonical y SEO. |
| F4 | Dominio definitivo en `SITE_URL` | DO | S | P0 | ⛔ P5 | |
| F5 | Deploy hook: reconstruir el sitio cuando cambie el catálogo en el CMS | DO · BE | M | P1 | ⬜ | Al ser estático, el catálogo se actualiza al reconstruir. |

### Épica G — Idiomas
| ID | Ítem | Perfil | Tam. | Prio. | Estado | Notas |
|---|---|---|---|---|---|---|
| G1 | Enrutado multilenguaje (`/es/`, `/en/`) | FE | L | P2 | ⬜ | Hoy solo pt-BR. |
| G2 | Mover textos de interfaz a diccionarios por idioma | FE | M | P2 | ⬜ | Prerrequisito de G1. |

### Épica H — Limpieza
| ID | Ítem | Perfil | Tam. | Prio. | Estado | Notas |
|---|---|---|---|---|---|---|
| H1 | Borrar `legacy/` cuando los módulos B1–B7 estén reconstruidos | FE | S | P1 | ⬜ | |
| H2 | Borrar la carpeta `.preview/` (archivos temporales de revisión visual) | FE | S | P1 | ⬜ | |

---

## Flujo de trabajo por ítem

1. Tomar un ítem cuyo estado sea ⬜ y sin bloqueos.
2. Leer `docs/ARQUITECTURA.md` (10 minutos).
3. Rama propia → implementar siguiendo la receta del §7.
4. Si es visual: añadir a `/guia-visual/` y adjuntar capturas (escritorio y móvil).
5. Revisión por el dueño del producto; correcciones sobre ese módulo, sin tocar los demás.
6. Marcar ✅ aquí.
