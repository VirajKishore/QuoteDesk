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
import { app } from './app.js';
import { EstimateModel } from './models/Estimate.js';
import { LeadModel } from './models/Lead.js';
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
  await EstimateModel.deleteMany({});
  await LeadModel.deleteMany({});
  await ServiceModel.deleteMany({});
});

describe('Leads API', () => {
  it('POST /api/leads creates a lead with status new', async () => {
    const response = await request(app).post('/api/leads').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      message: 'Need a full house cleaning for a 3-bedroom home.',
    });

    expect(response.status).toBe(201);
    expect(response.body.lead).toMatchObject({
      name: 'Jane Doe',
      email: 'jane@example.com',
      message: 'Need a full house cleaning for a 3-bedroom home.',
      status: 'new',
    });
    expect(response.body.lead._id).toBeDefined();
  });

  it('POST /api/leads rejects an invalid email with 400', async () => {
    const response = await request(app).post('/api/leads').send({
      name: 'Jane Doe',
      email: 'not-an-email',
      message: 'Need a full house cleaning for a 3-bedroom home.',
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/leads rejects a too-short message with 400', async () => {
    const response = await request(app).post('/api/leads').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      message: 'Too short',
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('GET /api/leads returns leads newest first and supports status filter', async () => {
    const older = await LeadModel.create({
      name: 'Older Lead',
      email: 'older@example.com',
      message: 'Older cleaning request message here.',
      status: 'new',
      createdAt: new Date('2026-01-01T10:00:00Z'),
    });
    const newerQuoted = await LeadModel.create({
      name: 'Newer Quoted Lead',
      email: 'quoted@example.com',
      message: 'Newer quoted cleaning request message.',
      status: 'quoted',
      createdAt: new Date('2026-01-02T10:00:00Z'),
    });

    const allRes = await request(app).get('/api/leads');
    expect(allRes.status).toBe(200);
    expect(
      (allRes.body.leads as Array<{ _id: string }>).map((l) => l._id),
    ).toEqual([newerQuoted._id.toString(), older._id.toString()]);

    const newRes = await request(app).get('/api/leads?status=new');
    expect(newRes.status).toBe(200);
    expect(
      (newRes.body.leads as Array<{ name: string }>).map((l) => l.name),
    ).toEqual(['Older Lead']);

    const quotedRes = await request(app).get('/api/leads?status=quoted');
    expect(quotedRes.status).toBe(200);
    expect(
      (quotedRes.body.leads as Array<{ name: string }>).map((l) => l.name),
    ).toEqual(['Newer Quoted Lead']);
  });

  it('GET /api/leads/:id returns { lead, estimates }', async () => {
    const service = await ServiceModel.create({
      name: 'Standard Home Cleaning',
      unitPriceCents: 12000,
      unit: 'visit',
    });
    const lead = await LeadModel.create({
      name: 'Alex Smith',
      email: 'alex@example.com',
      message: 'Looking for a standard cleaning next week.',
      status: 'quoted',
    });
    await EstimateModel.create({
      leadId: lead._id,
      lineItems: [
        {
          serviceId: service._id,
          name: service.name,
          quantity: 1,
          unitPriceCents: service.unitPriceCents,
          lineTotalCents: 12000,
        },
      ],
      totalCents: 12000,
      replyMessage: 'Here is your estimate for a standard home cleaning.',
    });

    const response = await request(app).get(`/api/leads/${lead._id}`);

    expect(response.status).toBe(200);
    expect(response.body.lead._id).toBe(lead._id.toString());
    expect(response.body.estimates).toHaveLength(1);
    expect(response.body.estimates[0].totalCents).toBe(12000);
  });

  it('GET /api/leads/:id returns 400 for invalid id format', async () => {
    const response = await request(app).get('/api/leads/not-a-valid-id');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('GET /api/leads/:id returns 404 for unknown id', async () => {
    const unknownId = new mongoose.Types.ObjectId().toString();
    const response = await request(app).get(`/api/leads/${unknownId}`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Lead not found',
      },
    });
  });
});
