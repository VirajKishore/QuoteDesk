import type {
  AiDraftResponse,
  Estimate,
  Lead,
  LeadDetail,
  LeadStatus,
  Service,
} from './types.ts';

interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
  };
}

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    let message = response.statusText || `Request failed (${response.status})`;
    let code: string | undefined;
    try {
      const body = (await response.json()) as ApiErrorBody;
      if (body.error?.message) {
        message = body.error.message;
      }
      if (body.error?.code) {
        code = body.error.code;
      }
    } catch {
      // Ignore JSON parse errors on non-JSON error responses
    }
    throw new ApiError(message, response.status, code);
  }
  return (await response.json()) as T;
}

export async function createLead(input: {
  name: string;
  email: string;
  message: string;
}): Promise<Lead> {
  const data = await requestJson<{ lead: Lead }>('/api/leads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return data.lead;
}

export async function getLeads(status?: LeadStatus | ''): Promise<Lead[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const data = await requestJson<{ leads: Lead[] }>(`/api/leads${query}`);
  return data.leads;
}

export async function getLead(id: string): Promise<LeadDetail> {
  return requestJson<LeadDetail>(`/api/leads/${encodeURIComponent(id)}`);
}

export async function getServices(): Promise<Service[]> {
  const data = await requestJson<{ services: Service[] }>('/api/services');
  return data.services;
}

export async function draftQuoteWithAi(
  leadId: string,
): Promise<AiDraftResponse> {
  return requestJson<AiDraftResponse>(
    `/api/leads/${encodeURIComponent(leadId)}/ai-draft`,
    { method: 'POST' },
  );
}

export async function createEstimate(
  leadId: string,
  input: {
    lineItems: Array<{ serviceId: string; quantity: number }>;
    replyMessage: string;
    aiDraft?: { model: string; promptVersion: string };
  },
): Promise<Estimate> {
  const data = await requestJson<{ estimate: Estimate }>(
    `/api/leads/${encodeURIComponent(leadId)}/estimates`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
  );
  return data.estimate;
}
