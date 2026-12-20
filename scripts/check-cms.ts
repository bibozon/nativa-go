// Valida el CMS EN VIVO contra lo que espera el sitio, sin construir nada. Uso:
//   CMS_URL=https://.../cms CMS_BYPASS_SECRET=... npm run cms:check
// Muestra conteos y problemas. Nunca imprime el secreto.
import { CmsApiClient } from '../src/infrastructure/catalog/cms-api-client';
import { diagnoseCmsCatalog } from '../src/infrastructure/catalog/cms-diagnostics';
import { mapCmsCatalog } from '../src/infrastructure/catalog/cms-mapper';

const baseUrl = (process.env.CMS_URL || '').trim();
if (!baseUrl) {
  console.error('Falta CMS_URL (termina en /cms). Ej: CMS_URL=https://.../cms npm run cms:check');
  process.exit(1);
}
const country = (process.env.CMS_COUNTRY || 'BR').trim();
const client = new CmsApiClient({ baseUrl, country, bypassSecret: (process.env.CMS_BYPASS_SECRET || '').trim() });

try {
  const raw = await client.fetchCatalog();
  const { errors, warnings } = diagnoseCmsCatalog(raw, { country });
  const mapped = mapCmsCatalog(raw);

  console.log(`CMS: ${new URL(baseUrl).host}   País: ${country}`);
  console.log(`  ciudades:            ${mapped.cities.length} (${mapped.cities.map((c) => `${c.name}: ${c.activityCount}`).join(', ')})`);
  console.log(`  actividades:         ${mapped.activities.length}`);
  console.log(`  con foto propia:     ${mapped.activities.filter((a) => a.image).length}`);
  console.log(`  categorías en uso:   ${[...new Set(mapped.activities.map((a) => a.category.label))].join(', ')}`);
  console.log(`  fotos de destino:    ${mapped.cities.filter((c) => c.imageUrl).length} de ${mapped.cities.length}`);
  console.log(`  datos de prueba:     ${mapped.hasSampleData ? 'SÍ (el sitio saldrá con aviso y noindex)' : 'no'}`);
  warnings.forEach((w) => console.log(`  ⚠ ${w}`));
  errors.forEach((e) => console.log(`  ✖ ${e}`));
  console.log(errors.length ? '\nResultado: NO LISTO para construir el sitio.' : '\nResultado: OK, el sitio puede construirse con este CMS.');
  process.exit(errors.length ? 1 : 0);
} catch (error) {
  console.error(`✖ No se pudo leer el CMS: ${(error as Error).message}`);
  console.error('  Si es 401/403: falta CMS_BYPASS_SECRET (Preview protegido). Si es 404: revisa que CMS_URL termine en /cms.');
  process.exit(1);
}
