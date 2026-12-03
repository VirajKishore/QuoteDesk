import { Schema, model } from 'mongoose';

export interface Service {
  name: string;
  unitPriceCents: number;
  unit: string;
}

const serviceSchema = new Schema<Service>({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  unitPriceCents: {
    type: Number,
    required: true,
    min: [0, 'unitPriceCents must be 0 or more'],
    validate: {
      validator: Number.isInteger,
      message: 'unitPriceCents must be a whole number',
    },
  },
  unit: {
    type: String,
    required: true,
    trim: true,
  },
});

export const ServiceModel = model<Service>('Service', serviceSchema);
