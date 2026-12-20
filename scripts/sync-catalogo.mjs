// Refresca src/data/catalog.snapshot.json con una muestra del catálogo del CMS
// (6 actividades por ciudad, de categorías distintas). Uso:
//   CMS_URL=https://.../cms CMS_BYPASS_SECRET=... npm run catalogo:sync
import { writeFile } from 'node:fs/promises';

const base = (process.env.CMS_URL || '').replace(/\/+$/, '');
if (!base) {
  console.error('Falta CMS_URL (termina en /cms).');
  process.exit(1);
}
const country = (process.env.CMS_COUNTRY || 'BR').trim();
const headers = { accept: 'application/json' };
if (process.env.CMS_BYPASS_SECRET) headers['x-vercel-protection-bypass'] = process.env.CMS_BYPASS_SECRET;

const get = async (p) => {
  const r = await fetch(`${base}/api/catalog/${p}`, { headers, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${r.status} en ${p}`);
  return r.json();
};

const cities = await get(`cities?country=${encodeURIComponent(country)}`);
const { categories } = await get('categories');
const experiences = [];
for (const c of cities) {
  const lista = await get(`experiences?country=${encodeURIComponent(country)}&city=${encodeURIComponent(c.slug)}&limit=60`);
  const vistas = new Set();
  const muestra = [];
  for (const e of lista) {
    if (!vistas.has(e.category.slug)) {
      vistas.add(e.category.slug);
      muestra.push(e);
    }
  }
  for (const e of lista) if (muestra.length < 6 && !muestra.includes(e)) muestra.push(e);
  for (const e of muestra.slice(0, 6)) {
    experiences.push({
      id: e.id, title: e.title, description: e.description, price: e.price,
      durationMinutes: e.durationMinutes, capacity: e.capacity, riskLevel: e.riskLevel,
      category: { name: e.category.name, slug: e.category.slug },
      city: { id: e.city.id, name: e.city.name, slug: c.slug },
      operator: { name: e.operator?.name ?? null }, image: e.image,
    });
  }
}
const salida = {
  fetchedFrom: base,
  fetchedAt: new Date().toISOString().slice(0, 10),
  cities: cities.map(({ id, name, slug, experienceCount }) => ({ id, name, slug, experienceCount })),
  categories: categories.map(({ id, name, slug }) => ({ id, name, slug })),
  experiences,
};
await writeFile(new URL('../src/data/catalog.snapshot.json', import.meta.url), JSON.stringify(salida, null, 1) + '\n');
console.log(`Copia local actualizada: ${experiences.length} actividades.`);
