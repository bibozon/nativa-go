import { describe, expect, it } from 'vitest';
import { mapCmsCatalog } from '../../src/infrastructure/catalog/cms-mapper';
import { makeCmsCatalog, makeExperience } from '../helpers/builders';

describe('mapCmsCatalog', () => {
  it('traduce una experiencia del CMS a una actividad del dominio', () => {
    const { activities } = mapCmsCatalog(makeCmsCatalog());
    expect(activities).toHaveLength(1);
    expect(activities[0]).toMatchObject({
      id: 'cmabcdef123456',
      title: 'Passeio de Barco',
      priceBRL: 150,
      durationMinutes: 90,
      capacity: 12,
      operatorName: 'Mar Azul',
      isSample: false,
      category: { slug: 'passeios-de-barco', label: 'Passeios de barco' },
      city: { name: 'Cabo Frio', slug: 'cabo-frio' },
    });
  });

  it('genera un slug estable con el título y el final del id', () => {
    const { activities } = mapCmsCatalog(makeCmsCatalog());
    expect(activities[0].slug).toBe('passeio-de-barco-123456');
  });

  it('convierte precio, duración y capacidad a número aunque lleguen como texto', () => {
    const raw = makeCmsCatalog({
      experiences: [
        makeExperience({
          price: '89.90' as unknown as number,
          durationMinutes: '60' as unknown as number,
          capacity: '8' as unknown as number,
        }),
      ],
    });
    const [a] = mapCmsCatalog(raw).activities;
    expect(a.priceBRL).toBe(89.9);
    expect(a.durationMinutes).toBe(60);
    expect(a.capacity).toBe(8);
  });

  describe('datos de prueba', () => {
    it('marca como prueba y limpia el prefijo "[PRUEBA]" del operador', () => {
      const raw = makeCmsCatalog({
        experiences: [makeExperience({ operator: { name: '[PRUEBA] Mar Azul' } })],
      });
      const result = mapCmsCatalog(raw);
      expect(result.activities[0].isSample).toBe(true);
      expect(result.activities[0].operatorName).toBe('Mar Azul');
      expect(result.hasSampleData).toBe(true);
    });

    it('marca como prueba si la descripción dice "dado fictício"', () => {
      const raw = makeCmsCatalog({
        experiences: [makeExperience({ description: 'Isto é um dado fictício.' })],
      });
      expect(mapCmsCatalog(raw).activities[0].isSample).toBe(true);
    });

    it('reconoce "dado ficticio" sin acento', () => {
      const raw = makeCmsCatalog({
        experiences: [makeExperience({ description: 'dado ficticio' })],
      });
      expect(mapCmsCatalog(raw).hasSampleData).toBe(true);
    });

    it('limpia "[PRUEBA]" también dentro de la descripción', () => {
      const raw = makeCmsCatalog({
        experiences: [makeExperience({ description: '[PRUEBA] Um passeio lindo.' })],
      });
      expect(mapCmsCatalog(raw).activities[0].description).toBe('Um passeio lindo.');
    });

    it('hasSampleData es false si ninguna actividad es de prueba', () => {
      expect(mapCmsCatalog(makeCmsCatalog()).hasSampleData).toBe(false);
    });
  });

  describe('ciudades', () => {
    it('vincula la ciudad por id y cuenta sus actividades', () => {
      const raw = makeCmsCatalog({
        experiences: [makeExperience({ id: 'aaaaaa111111' }), makeExperience({ id: 'bbbbbb222222' })],
      });
      const { cities } = mapCmsCatalog(raw);
      expect(cities).toHaveLength(1);
      expect(cities[0].activityCount).toBe(2);
    });

    it('vincula por nombre si la experiencia no trae id de ciudad', () => {
      const raw = makeCmsCatalog({
        experiences: [makeExperience({ city: { name: 'Cabo Frio' } })],
      });
      expect(mapCmsCatalog(raw).activities).toHaveLength(1);
    });

    it('omite experiencias de una ciudad que el CMS no lista', () => {
      const raw = makeCmsCatalog({
        experiences: [makeExperience({ city: { id: '999', name: 'Atlantis' } })],
      });
      expect(mapCmsCatalog(raw).activities).toEqual([]);
    });

    it('no devuelve ciudades sin actividades', () => {
      const raw = makeCmsCatalog({
        cities: [
          { id: '25', name: 'Cabo Frio', slug: 'cabo-frio' },
          { id: '30', name: 'Armação dos Búzios', slug: 'armação-dos-búzios' },
        ],
      });
      expect(mapCmsCatalog(raw).cities.map((c) => c.name)).toEqual(['Cabo Frio']);
    });

    it('crea el slug de la ciudad sin acentos (el del CMS se ignora)', () => {
      const raw = makeCmsCatalog({
        cities: [{ id: '30', name: 'Armação dos Búzios', slug: 'armação-dos-búzios' }],
        experiences: [makeExperience({ city: { id: '30', name: 'Armação dos Búzios' } })],
      });
      expect(mapCmsCatalog(raw).cities[0].slug).toBe('armacao-dos-buzios');
    });
  });

  describe('campos opcionales', () => {
    it('tolera operador y descripción nulos', () => {
      const raw = makeCmsCatalog({
        experiences: [makeExperience({ operator: null, description: null })],
      });
      const [a] = mapCmsCatalog(raw).activities;
      expect(a.operatorName).toBe('');
      expect(a.description).toBe('');
      expect(a.isSample).toBe(false);
    });

    it('conserva la imagen cuando existe', () => {
      const raw = makeCmsCatalog({
        experiences: [makeExperience({ image: 'https://cdn.exemplo.com/a.jpg' })],
      });
      expect(mapCmsCatalog(raw).activities[0].image).toBe('https://cdn.exemplo.com/a.jpg');
    });

    it('usa el nombre del CMS para categorías desconocidas', () => {
      const raw = makeCmsCatalog({
        experiences: [makeExperience({ category: { name: 'Astronomia', slug: 'astronomia' } })],
      });
      expect(mapCmsCatalog(raw).activities[0].category).toMatchObject({
        slug: 'astronomia',
        label: 'Astronomia',
      });
    });
  });

  it('con un catálogo vacío devuelve listas vacías', () => {
    const result = mapCmsCatalog({ cities: [], categories: [], experiences: [] });
    expect(result).toEqual({ cities: [], activities: [], hasSampleData: false });
  });

  describe('fotos de destino (CMS)', () => {
    const visual = (title: string, imageUrl = 'https://img.test/a.jpg') => ({
      hero: [],
      photoSlider: [],
      destinations: [{ imageUrl, title, emoji: '🌊' }],
    });

    it('asigna la foto a la ciudad cuyo nombre coincide con el título del slide', () => {
      const raw = makeCmsCatalog({ visual: visual('Cabo Frio', 'https://img.test/cabo.jpg') });
      expect(mapCmsCatalog(raw).cities[0].imageUrl).toBe('https://img.test/cabo.jpg');
    });

    it('la coincidencia ignora mayúsculas y acentos', () => {
      const raw = makeCmsCatalog({
        cities: [{ id: '30', name: 'Armação dos Búzios', slug: 'x' }],
        experiences: [makeExperience({ city: { id: '30', name: 'Armação dos Búzios' } })],
        visual: visual('ARMACAO DOS BUZIOS'),
      });
      expect(mapCmsCatalog(raw).cities[0].imageUrl).toBe('https://img.test/a.jpg');
    });

    it('un slide de otra ciudad no se asigna a ninguna', () => {
      const raw = makeCmsCatalog({ visual: visual('Rio de Janeiro') });
      expect(mapCmsCatalog(raw).cities[0].imageUrl).toBeUndefined();
    });

    it('sin datos visuales las ciudades quedan sin foto', () => {
      expect(mapCmsCatalog(makeCmsCatalog()).cities[0].imageUrl).toBeUndefined();
    });
  });
});
