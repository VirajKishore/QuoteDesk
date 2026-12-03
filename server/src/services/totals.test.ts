import { describe, expect, it } from 'vitest';
import { AppError } from '../middleware/errorHandler.js';
import {
  calculateTotals,
  type LineItemInput,
  type ServiceCatalogItem,
} from './totals.js';

const SERVICES: ServiceCatalogItem[] = [
  { _id: 'svc-1', name: 'Standard Home Cleaning', unitPriceCents: 12000 },
  { _id: 'svc-2', name: 'Bathroom Scrub & Sanitize', unitPriceCents: 4500 },
];

describe('calculateTotals', () => {
  it('calculates line totals and grand total for valid items', () => {
    const result = calculateTotals(
      [
        { serviceId: 'svc-1', quantity: 1 },
        { serviceId: 'svc-2', quantity: 2 },
      ],
      SERVICES,
    );

    expect(result).toEqual({
      lineItems: [
        {
          serviceId: 'svc-1',
          name: 'Standard Home Cleaning',
          quantity: 1,
          unitPriceCents: 12000,
          lineTotalCents: 12000,
        },
        {
          serviceId: 'svc-2',
          name: 'Bathroom Scrub & Sanitize',
          quantity: 2,
          unitPriceCents: 4500,
          lineTotalCents: 9000,
        },
      ],
      totalCents: 21000,
    });
  });

  it('returns empty lineItems and 0 totalCents for an empty list', () => {
    expect(calculateTotals([], SERVICES)).toEqual({
      lineItems: [],
      totalCents: 0,
    });
  });

  it('accepts a quantity of 100', () => {
    const result = calculateTotals(
      [{ serviceId: 'svc-2', quantity: 100 }],
      SERVICES,
    );

    expect(result.lineItems[0]?.lineTotalCents).toBe(450000);
    expect(result.totalCents).toBe(450000);
  });

  it('rejects a quantity of 0', () => {
    expect(() =>
      calculateTotals([{ serviceId: 'svc-1', quantity: 0 }], SERVICES),
    ).toThrow(AppError);
  });

  it('rejects a decimal quantity of 1.5', () => {
    expect(() =>
      calculateTotals([{ serviceId: 'svc-1', quantity: 1.5 }], SERVICES),
    ).toThrow(AppError);
  });

  it('rejects an unknown service id', () => {
    expect(() =>
      calculateTotals([{ serviceId: 'svc-unknown', quantity: 1 }], SERVICES),
    ).toThrow(AppError);
  });

  it('ignores any price or total passed in the input', () => {
    const tamperedInput = [
      {
        serviceId: 'svc-1',
        quantity: 2,
        unitPriceCents: 1,
        lineTotalCents: 2,
      },
    ] as unknown as LineItemInput[];

    const result = calculateTotals(tamperedInput, SERVICES);

    expect(result.lineItems[0]?.unitPriceCents).toBe(12000);
    expect(result.lineItems[0]?.lineTotalCents).toBe(24000);
    expect(result.totalCents).toBe(24000);
  });
});
