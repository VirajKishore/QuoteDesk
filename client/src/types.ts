export type LeadStatus = 'new' | 'quoted';

export interface Lead {
  _id: string;
  name: string;
  email: string;
  message: string;
  status: LeadStatus;
  createdAt: string;
}

export interface Service {
  _id: string;
  name: string;
  unitPriceCents: number;
  unit: string;
}

export interface EstimateLineItem {
  serviceId: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
}

export interface Estimate {
  _id: string;
  leadId: string;
  lineItems: EstimateLineItem[];
  totalCents: number;
  replyMessage: string;
  aiDraft?: {
    model: string;
    promptVersion: string;
  };
  createdAt: string;
}

export interface LeadDetail {
  lead: Lead;
  estimates: Estimate[];
}

export interface AiDraftResponse {
  draft: {
    language: string;
    summary: string;
    lineItems: Array<{ serviceId: string; quantity: number }>;
    replyMessage: string;
  };
  totals: {
    lineItems: EstimateLineItem[];
    totalCents: number;
  };
  model: string;
  promptVersion: string;
}
