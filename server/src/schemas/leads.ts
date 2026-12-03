import mongoose from 'mongoose';
import { z } from 'zod';

export const createLeadBodySchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email: z.string().trim().email('Valid email is required'),
  message: z
    .string()
    .trim()
    .min(10, 'Message must be at least 10 characters')
    .max(2000, 'Message must be at most 2000 characters'),
});

export const listLeadsQuerySchema = z.object({
  status: z.preprocess(
    (val) => (val === '' ? undefined : val),
    z.enum(['new', 'quoted']).optional(),
  ),
});

export const leadIdParamSchema = z.object({
  id: z
    .string()
    .refine((val) => mongoose.Types.ObjectId.isValid(val), 'Invalid lead id'),
});

export const createEstimateBodySchema = z.object({
  lineItems: z.array(
    z.object({
      serviceId: z.string().trim().min(1, 'serviceId is required'),
      quantity: z
        .number()
        .int('Quantity must be a whole number')
        .min(1, 'Quantity must be at least 1')
        .max(100, 'Quantity must be at most 100'),
    }),
  ),
  replyMessage: z.string().trim().min(1, 'Reply message is required'),
  aiDraft: z
    .object({
      model: z.string().trim().min(1),
      promptVersion: z.string().trim().min(1),
    })
    .optional(),
});
