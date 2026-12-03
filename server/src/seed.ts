import 'dotenv/config';
import mongoose from 'mongoose';
import { z } from 'zod';
import { ServiceModel, type Service } from './models/Service.js';

const seedEnvSchema = z.object({
  MONGODB_URI: z.string().trim().min(1, 'MONGODB_URI is required'),
});

const CLEANING_SERVICES: Service[] = [
  { name: 'Bathroom Scrub & Sanitize', unitPriceCents: 4500, unit: 'room' },
  { name: 'Deep Kitchen Clean', unitPriceCents: 8500, unit: 'visit' },
  { name: 'Move-Out Full Clean', unitPriceCents: 25000, unit: 'visit' },
  { name: 'Standard Home Cleaning', unitPriceCents: 12000, unit: 'visit' },
  { name: 'Window Washing (Interior)', unitPriceCents: 6000, unit: 'hour' },
];

async function seed(): Promise<void> {
  const parsed = seedEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  await mongoose.connect(parsed.data.MONGODB_URI);

  try {
    await ServiceModel.deleteMany({});
    await ServiceModel.insertMany(CLEANING_SERVICES);
    console.log(`Seeded ${CLEANING_SERVICES.length} services.`);
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((err: unknown) => {
  console.error('Seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
