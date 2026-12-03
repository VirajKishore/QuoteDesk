import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import { app, createApp } from './app.js';
import { ServiceModel } from './models/Service.js';

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
}, 120_000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await ServiceModel.deleteMany({});
});

describe('API foundation', () => {
  it('GET /api/health returns 200', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('returns 404 in standard error shape for an unknown route', async () => {
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
      },
    });
  });

  it('returns 500 without a stack trace for an unexpected error', async () => {
    const testApp = createApp((instance) => {
      instance.get('/api/test-throw', () => {
        throw new Error('Sensitive internal failure');
      });
    });

    const response = await request(testApp).get('/api/test-throw');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
      },
    });
    expect(JSON.stringify(response.body)).not.toContain('stack');
    expect(JSON.stringify(response.body)).not.toContain(
      'Sensitive internal failure',
    );
  });
});

describe('Service model & GET /api/services', () => {
  it('rejects a negative or decimal price', async () => {
    await expect(
      ServiceModel.create({
        name: 'Negative Service',
        unitPriceCents: -100,
        unit: 'visit',
      }),
    ).rejects.toThrow();

    await expect(
      ServiceModel.create({
        name: 'Decimal Service',
        unitPriceCents: 19.99,
        unit: 'visit',
      }),
    ).rejects.toThrow();
  });

  it('GET /api/services returns services sorted by name', async () => {
    await ServiceModel.insertMany([
      { name: 'Window Washing', unitPriceCents: 6000, unit: 'hour' },
      { name: 'Bathroom Scrub', unitPriceCents: 4500, unit: 'room' },
      { name: 'Deep Kitchen Clean', unitPriceCents: 8500, unit: 'visit' },
    ]);

    const response = await request(app).get('/api/services');

    expect(response.status).toBe(200);
    expect(
      (response.body.services as Array<{ name: string }>).map((s) => s.name),
    ).toEqual(['Bathroom Scrub', 'Deep Kitchen Clean', 'Window Washing']);
  });
});
