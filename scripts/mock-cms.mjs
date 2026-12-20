// CMS SIMULADO para desarrollo y pruebas: imita /cms/api/catalog/* con la misma forma que el CMS real
// (verificada en el código del CMS: ExperienceCardDTO, cities, categories, country-visual).
//
//   npm run cms:mock                       → http://localhost:4400/cms
//   CMS_URL=http://localhost:4400/cms npm run dev
//
// Variables: MOCK_CMS_PORT (4400) · MOCK_CMS_SECRET (si se define, exige el header x-vercel-protection-bypass,
// como un Preview protegido de Vercel).
//
// Volumen = el de Preview real: 3 ciudades de Brasil × 9 categorías × 10 = 270 actividades (+ 5 de Colombia para
// comprobar que el filtro por país funciona). No es un dato real: los operadores llevan "[PRUEBA]".
import { createServer } from 'node:http';

const PORT = Number(process.env.MOCK_CMS_PORT || 4400);
const SECRET = process.env.MOCK_CMS_SECRET || '';

const CATEGORIES = [
  ['aventura', 'Aventura'], ['bienestar', 'Bienestar'], ['buceo', 'Buceo'], ['cultura', 'Cultura'],
  ['gastronomia', 'Gastronomía'], ['naturaleza', 'Naturaleza'], ['paseos-barco', 'Paseos en barco'],
  ['playa', 'Playa'], ['senderismo', 'Senderismo'],
].map(([slug, name], i) => ({ id: `cat-${i + 1}`, name, slug, depositRate: 0.2 }));

const CITIES = [
  { id: '25', name: 'Cabo Frio', country: 'BR' },
  { id: '28', name: 'Arraial do Cabo', country: 'BR' },
  { id: '30', name: 'Armação dos Búzios', country: 'BR' },
  { id: '90', name: 'Santa Marta', country: 'CO' },
];
const slugOf = (name) => name.toLowerCase().replace(/ /g, '-'); // igual que PrismaCityRepository

const VERBS = { aventura: 'Aventura de tirolesa', bienestar: 'Yoga ao nascer do sol', buceo: 'Mergulho de batismo',
  cultura: 'Tour cultural', gastronomia: 'Degustação de frutos do mar', naturaleza: 'Observação de aves',
  'paseos-barco': 'Passeio de barco', playa: 'Dia de praia', senderismo: 'Trilha guiada' };

const experiences = [];
let n = 0;
for (const city of CITIES) {
  const perCategory = city.country === 'BR' ? 10 : 1;
  for (const category of CATEGORIES.slice(0, city.country === 'BR' ? 9 : 5)) {
    for (let k = 1; k <= perCategory; k++) {
      n++;
      const operator = `[PRUEBA] Operador ${city.name} ${(k % 2) + 1}`;
      experiences.push({
        id: `cmock${String(n).padStart(6, '0')}x${String(n * 7919).slice(-5)}`,
        title: `${VERBS[category.slug]} ${k} em ${city.name}`,
        description: `[PRUEBA] ${VERBS[category.slug]} com guia local em ${city.name}. Este é um dado fictício do piloto.`,
        image: n % 3 === 0 ? `http://localhost:${PORT}/img/activity-${n % 5}.svg` : null,
        price: 40 + ((n * 13) % 260),
        durationMinutes: 60 + ((n * 30) % 300),
        capacity: 4 + (n % 12),
        riskLevel: ['LOW', 'MEDIUM', 'HIGH'][n % 3],
        createdAt: '2026-12-01T00:00:00.000Z',
        city: { id: city.id, name: city.name, country: city.country === 'BR' ? 'Brasil' : 'Colombia' },
        category,
        operator: { id: `op-${city.id}-${k % 2}`, name: operator, phone: null },
        _country: city.country,
      });
    }
  }
}

const svg = (a, b) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/></svg>`;
const PALETTE = [['#045d80', '#0eaebc'], ['#d94a05', '#f59e0b'], ['#5a3df0', '#0eaebc'], ['#047857', '#34d399'], ['#071a2b', '#0eaebc']];

const json = (res, status, body) => {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
};

createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const path = url.pathname;

  const img = path.match(/^\/img\/(?:activity-(\d)|city-(\d))\.svg$/);
  if (img) {
    const [a, b] = PALETTE[Number(img[1] ?? img[2]) % PALETTE.length];
    res.writeHead(200, { 'content-type': 'image/svg+xml' });
    return res.end(svg(a, b));
  }

  if (SECRET && req.headers['x-vercel-protection-bypass'] !== SECRET) {
    return json(res, 401, { error: 'Authentication Required (simulado)' });
  }

  const country = (url.searchParams.get('country') || '').toUpperCase();
  const byCountry = (c) => !country || c._country === country || c.country === country;

  if (path === '/cms/api/catalog/cities') {
    const list = CITIES.filter(byCountry).map((c) => ({
      id: c.id, name: c.name, slug: slugOf(c.name),
      experienceCount: experiences.filter((e) => e.city.id === c.id).length,
    }));
    return json(res, 200, list);
  }
  if (path === '/cms/api/catalog/categories') {
    return json(res, 200, { ok: true, categories: CATEGORIES });
  }
  if (path === '/cms/api/catalog/experiences') {
    const limit = Math.min(Number(url.searchParams.get('limit')) || 20, 100);
    const page = Math.max(Number(url.searchParams.get('page')) || 1, 1);
    const list = experiences.filter(byCountry).sort((a, b) => (a.id < b.id ? -1 : 1));
    const slice = list.slice((page - 1) * limit, page * limit).map(({ _country, ...e }) => e);
    return json(res, 200, slice);
  }
  if (path === '/cms/api/catalog/country-visual') {
    const code = (url.searchParams.get('country') || '').toLowerCase();
    if (code !== 'br') return json(res, 200, { hero: [], photoSlider: [], destinations: [] });
    return json(res, 200, {
      hero: [],
      photoSlider: [],
      destinations: CITIES.filter((c) => c.country === 'BR').map((c, i) => ({
        imageUrl: `http://localhost:${PORT}/img/city-${i}.svg`, title: c.name, emoji: '🌊',
      })),
    });
  }
  json(res, 404, { error: 'not found' });
}).listen(PORT, () => {
  console.log(`CMS simulado en http://localhost:${PORT}/cms  (${experiences.length} actividades, ${SECRET ? 'protegido' : 'sin protección'})`);
});
