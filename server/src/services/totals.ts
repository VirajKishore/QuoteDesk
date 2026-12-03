import { AppError } from '../middleware/errorHandler.js';

export interface LineItemInput {
  serviceId: string;
  quantity: number;
}

export interface ServiceCatalogItem {
  _id: string | { toString(): string };
  name: string;
  unitPriceCents: number;
}

export interface CalculatedLineItem {
  serviceId: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
}

export interface CalculatedTotals {
  lineItems: CalculatedLineItem[];
  totalCents: number;
}

export function calculateTotals(
  lineItems: LineItemInput[],
  services: ServiceCatalogItem[],
): CalculatedTotals {
  const serviceById = new Map<string, ServiceCatalogItem>();
  for (const service of services) {
    serviceById.set(service._id.toString(), service);
  }

  const calculatedItems: CalculatedLineItem[] = [];
  let totalCents = 0;

  for (const item of lineItems) {
    if (
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 100
    ) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Quantity must be a whole number from 1 to 100',
        400,
      );
    }

    const service = serviceById.get(item.serviceId);
    if (!service) {
      throw new AppError(
        'VALIDATION_ERROR',
        `Unknown service: ${item.serviceId}`,
        400,
      );
    }

    const lineTotalCents = service.unitPriceCents * item.quantity;
    totalCents += lineTotalCents;

    calculatedItems.push({
      serviceId: service._id.toString(),
      name: service.name,
      quantity: item.quantity,
      unitPriceCents: service.unitPriceCents,
      lineTotalCents,
    });
  }

  return {
    lineItems: calculatedItems,
    totalCents,
  };
}
