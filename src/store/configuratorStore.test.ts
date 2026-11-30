import { describe, expect, it } from 'vitest';
import {
  calculateInstallment,
  calculateTotalPrice,
  formatPrice,
  type CarConfiguration,
  type OptionalFeature,
} from './configuratorStore';

const createConfig = (
  overrides: Partial<CarConfiguration> = {}
): CarConfiguration => ({
  exteriorColor: 'glacier-blue',
  interiorColor: 'carbon-black',
  wheelType: 'aero',
  optionals: [],
  ...overrides,
});

describe('configuratorStore pure functions', () => {
  describe('calculateTotalPrice', () => {
    it('returns the base price for the default configuration', () => {
      const config = createConfig();
      expect(calculateTotalPrice(config)).toBe(40000);
    });

    it('adds the sport wheels price when wheelType is sport', () => {
      const config = createConfig({ wheelType: 'sport' });
      expect(calculateTotalPrice(config)).toBe(42000);
    });

    it('adds individual optional prices correctly', () => {
      expect(
        calculateTotalPrice(createConfig({ optionals: ['precision-park'] }))
      ).toBe(45500);

      expect(
        calculateTotalPrice(createConfig({ optionals: ['flux-capacitor'] }))
      ).toBe(45000);
    });

    it('sums base price, sport wheels, and multiple optionals', () => {
      const config = createConfig({
        wheelType: 'sport',
        optionals: ['precision-park', 'flux-capacitor'],
      });
      expect(calculateTotalPrice(config)).toBe(52500);
    });

    it('ignores unknown optionals and handles invalid optionals array', () => {
      const withUnknownOptional = createConfig({
        optionals: ['unknown-optional' as OptionalFeature],
      });
      expect(calculateTotalPrice(withUnknownOptional)).toBe(40000);

      const withInvalidArray = createConfig({
        optionals: undefined as unknown as OptionalFeature[],
      });
      expect(calculateTotalPrice(withInvalidArray)).toBe(40000);
    });
  });

  describe('calculateInstallment', () => {
    it('calculates 12x installment with 2% monthly compound interest rounded to 2 decimals', () => {
      expect(calculateInstallment(40000)).toBe(3782.38);
      expect(calculateInstallment(52500)).toBe(4964.38);
    });

    it('returns 0 when total is 0', () => {
      expect(calculateInstallment(0)).toBe(0);
    });
  });

  describe('formatPrice', () => {
    it('formats numbers as Brazilian Real (BRL) currency', () => {
      expect(formatPrice(40000).replace(/\u00a0/g, ' ')).toBe('R$ 40.000,00');
      expect(formatPrice(3782.38).replace(/\u00a0/g, ' ')).toBe('R$ 3.782,38');
      expect(formatPrice(0).replace(/\u00a0/g, ' ')).toBe('R$ 0,00');
    });
  });
});
