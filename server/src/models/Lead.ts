import { Schema, model } from 'mongoose';

export type LeadStatus = 'new' | 'quoted';

export interface Lead {
  name: string;
  email: string;
  message: string;
  status: LeadStatus;
  createdAt: Date;
}

const leadSchema = new Schema<Lead>({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    trim: true,
  },
  message: {
    type: String,
    required: true,
    maxlength: 2000,
  },
  status: {
    type: String,
    enum: ['new', 'quoted'],
    default: 'new',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    required: true,
  },
});

leadSchema.index({ status: 1, createdAt: -1 });

export const LeadModel = model<Lead>('Lead', leadSchema);
