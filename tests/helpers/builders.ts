import type { Activity, Category, City } from '../../src/domain/catalog/types';
import type { CmsCatalog, CmsExperience } from '../../src/infrastructure/catalog/cms-types';

/** Constructores de datos de prueba: cada prueba declara solo lo que le importa. */

export const makeCity = (over: Partial<City> = {}): City => ({
  id: '1',
  name: 'Cabo Frio',
  slug: 'cabo-frio',
  activityCount: 0,
  ...over,
});

export const makeCategory = (over: Partial<Category> = {}): Category => ({
  slug: 'playa',
  label: 'Praia',
  emoji: '🏖️',
  ...over,
});

let sequence = 0;

export const makeActivity = (over: Partial<Activity> = {}): Activity => {
  sequence++;
  return {
    id: `act-${sequence}`,
    slug: `atividade-${sequence}`,
    title: `Atividade ${sequence}`,
    description: 'Descrição',
    priceBRL: 100,
    durationMinutes: 120,
    capacity: 10,
    image: null,
    category: makeCategory(),
    city: makeCity(),
    operatorName: 'Operador',
    isSample: false,
    ...over,
  };
};

export const makeExperience = (over: Partial<CmsExperience> = {}): CmsExperience => ({
  id: 'cmabcdef123456',
  title: 'Passeio de Barco',
  description: 'Um passeio.',
  price: 150,
  durationMinutes: 90,
  capacity: 12,
  image: null,
  category: { name: 'Paseos en barco', slug: 'paseos-barco' },
  city: { id: '25', name: 'Cabo Frio', slug: 'cabo-frio' },
  operator: { name: 'Mar Azul' },
  ...over,
});

export const makeCmsCatalog = (over: Partial<CmsCatalog> = {}): CmsCatalog => ({
  cities: [{ id: '25', name: 'Cabo Frio', slug: 'cabo-frio' }],
  categories: [],
  experiences: [makeExperience()],
  ...over,
});
