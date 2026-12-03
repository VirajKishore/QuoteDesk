import { Schema, Types, model } from 'mongoose';

export interface EstimateLineItem {
  serviceId: Types.ObjectId;
  name: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
}

export interface AiDraft {
  model: string;
  promptVersion: string;
}

export interface Estimate {
  leadId: Types.ObjectId;
  lineItems: EstimateLineItem[];
  totalCents: number;
  replyMessage: string;
  aiDraft?: AiDraft;
  createdAt: Date;
}

const estimateLineItemSchema = new Schema<EstimateLineItem>(
  {
    serviceId: {
      type: Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'quantity must be a whole number',
      },
    },
    unitPriceCents: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'unitPriceCents must be a whole number',
      },
    },
    lineTotalCents: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'lineTotalCents must be a whole number',
      },
    },
  },
  { _id: false },
);

const aiDraftSchema = new Schema<AiDraft>(
  {
    model: {
      type: String,
      required: true,
    },
    promptVersion: {
      type: String,
      required: true,
    },
  },
  { _id: false },
);

const estimateSchema = new Schema<Estimate>({
  leadId: {
    type: Schema.Types.ObjectId,
    ref: 'Lead',
    required: true,
  },
  lineItems: {
    type: [estimateLineItemSchema],
    required: true,
  },
  totalCents: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: Number.isInteger,
      message: 'totalCents must be a whole number',
    },
  },
  replyMessage: {
    type: String,
    required: true,
  },
  aiDraft: {
    type: aiDraftSchema,
    required: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    required: true,
  },
});

estimateSchema.index({ leadId: 1 });

export const EstimateModel = model<Estimate>('Estimate', estimateSchema);
