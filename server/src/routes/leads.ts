import { Router } from 'express';
import { AppError } from '../middleware/errorHandler.js';
import { EstimateModel } from '../models/Estimate.js';
import { LeadModel } from '../models/Lead.js';
import { ServiceModel } from '../models/Service.js';
import {
  createEstimateBodySchema,
  createLeadBodySchema,
  leadIdParamSchema,
  listLeadsQuerySchema,
} from '../schemas/leads.js';
import { calculateTotals } from '../services/totals.js';

export const leadsRouter = Router();

leadsRouter.post('/', async (req, res, next) => {
  try {
    const body = createLeadBodySchema.parse(req.body);
    const lead = await LeadModel.create({
      name: body.name,
      email: body.email,
      message: body.message,
      status: 'new',
    });
    res.status(201).json({ lead });
  } catch (err) {
    next(err);
  }
});

leadsRouter.get('/', async (req, res, next) => {
  try {
    const { status } = listLeadsQuerySchema.parse(req.query);
    const filter = status ? { status } : {};
    const leads = await LeadModel.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ leads });
  } catch (err) {
    next(err);
  }
});

leadsRouter.get('/:id', async (req, res, next) => {
  try {
    const { id } = leadIdParamSchema.parse(req.params);
    const lead = await LeadModel.findById(id).lean();
    if (!lead) {
      throw new AppError('NOT_FOUND', 'Lead not found', 404);
    }

    const estimates = await EstimateModel.find({ leadId: lead._id })
      .sort({ createdAt: -1 })
      .lean();

    res.json({ lead, estimates });
  } catch (err) {
    next(err);
  }
});

leadsRouter.post('/:id/estimates', async (req, res, next) => {
  try {
    const { id } = leadIdParamSchema.parse(req.params);
    const body = createEstimateBodySchema.parse(req.body);

    const lead = await LeadModel.findById(id);
    if (!lead) {
      throw new AppError('NOT_FOUND', 'Lead not found', 404);
    }

    const services = await ServiceModel.find().lean();
    const calculated = calculateTotals(body.lineItems, services);

    const estimate = await EstimateModel.create({
      leadId: lead._id,
      lineItems: calculated.lineItems,
      totalCents: calculated.totalCents,
      replyMessage: body.replyMessage,
      ...(body.aiDraft ? { aiDraft: body.aiDraft } : {}),
    });

    lead.status = 'quoted';
    await lead.save();

    res.status(201).json({ estimate });
  } catch (err) {
    next(err);
  }
});
