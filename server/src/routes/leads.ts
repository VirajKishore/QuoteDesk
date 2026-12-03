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
import { createAiService, type AiService } from '../services/ai/index.js';
import { calculateTotals } from '../services/totals.js';

export function createLeadsRouter(injectedAiService?: AiService): Router {
  const router = Router();

  router.post('/', async (req, res, next) => {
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

  router.get('/', async (req, res, next) => {
    try {
      const { status } = listLeadsQuerySchema.parse(req.query);
      const filter = status ? { status } : {};
      const leads = await LeadModel.find(filter).sort({ createdAt: -1 }).lean();
      res.json({ leads });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', async (req, res, next) => {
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

  router.post('/:id/ai-draft', async (req, res, next) => {
    try {
      const { id } = leadIdParamSchema.parse(req.params);
      const lead = await LeadModel.findById(id).lean();
      if (!lead) {
        throw new AppError('NOT_FOUND', 'Lead not found', 404);
      }

      const services = await ServiceModel.find().sort({ name: 1 }).lean();
      const aiService = injectedAiService ?? createAiService();
      const rawDraft = await aiService.draftQuote({
        message: lead.message,
        services,
      });

      const validServiceIds = new Set(services.map((s) => s._id.toString()));
      const validLineItems = rawDraft.lineItems.filter((item) =>
        validServiceIds.has(item.serviceId),
      );
      const totals = calculateTotals(validLineItems, services);

      res.json({
        draft: {
          ...rawDraft,
          lineItems: validLineItems,
        },
        totals,
        model: aiService.model,
        promptVersion: aiService.promptVersion,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/estimates', async (req, res, next) => {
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

  return router;
}

export const leadsRouter = createLeadsRouter();
