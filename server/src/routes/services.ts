import { Router } from 'express';
import { ServiceModel } from '../models/Service.js';

export const servicesRouter = Router();

servicesRouter.get('/', async (_req, res, next) => {
  try {
    const services = await ServiceModel.find().sort({ name: 1 }).lean();
    res.json({ services });
  } catch (err) {
    next(err);
  }
});
