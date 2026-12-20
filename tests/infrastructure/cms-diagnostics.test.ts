import { describe, expect, it } from 'vitest';
import { diagnoseCmsCatalog } from '../../src/infrastructure/catalog/cms-diagnostics';
import { makeCmsCatalog, makeExperience } from '../helpers/builders';

describe('diagnoseCmsCatalog', () => {
  it('un catálogo normal no tiene errores ni avisos', () => {
    expect(diagnoseCmsCatalog(makeCmsCatalog())).toEqual({ errors: [], warnings: [] });
  });

  describe('errores (el build debe fallar)', () => {
    it('0 actividades', () => {
      const { errors } = diagnoseCmsCatalog(makeCmsCatalog({ experiences: [] }), { country: 'XX' });
      expect(errors.join(' ')).toMatch(/0 actividades.*"XX".*CMS_COUNTRY/);
    });

    it('0 ciudades', () => {
      const { errors } = diagnoseCmsCatalog(makeCmsCatalog({ cities: [] }));
      expect(errors.join(' ')).toMatch(/0 ciudades/);
    });
  });

  describe('avisos (publicable, pero hay que mirarlo)', () => {
    it('actividades cuya ciudad no está en la lista (se omitirían)', () => {
      const raw = makeCmsCatalog({ experiences: [makeExperience(), makeExperience({ id: 'otra000001', city: { id: '999', name: 'Atlantis' } })] });
      const { warnings, errors } = diagnoseCmsCatalog(raw);
      expect(errors).toEqual([]);
      expect(warnings.join(' ')).toMatch(/1 actividad.*omiten.*Atlantis/);
    });

    it('ids repetidos', () => {
      const raw = makeCmsCatalog({ experiences: [makeExperience(), makeExperience()] });
      expect(diagnoseCmsCatalog(raw).warnings.join(' ')).toMatch(/id repetido/);
    });

    it('precio o duración inválidos', () => {
      const raw = makeCmsCatalog({ experiences: [makeExperience({ price: 0, title: 'Gratis raro' })] });
      expect(diagnoseCmsCatalog(raw).warnings.join(' ')).toMatch(/inválidos.*Gratis raro/);
    });

    it('categorías sin traducción', () => {
      const raw = makeCmsCatalog({ experiences: [makeExperience({ category: { name: 'Astronomia', slug: 'astronomia' } })] });
      expect(diagnoseCmsCatalog(raw).warnings.join(' ')).toMatch(/sin traducción.*astronomia.*taxonomy\.ts/);
    });

    it('una categoría conocida no genera aviso', () => {
      expect(diagnoseCmsCatalog(makeCmsCatalog()).warnings).toEqual([]);
    });
  });
});
