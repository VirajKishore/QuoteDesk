import type { Lead, LeadDetail, LeadStatus } from './types.ts';

interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
  };
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    let message = response.statusText || `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as ApiErrorBody;
      if (body.error?.message) {
        message = body.error.message;
      }
    } catch {
      // Ignore JSON parse errors on non-JSON error responses
    }
    throw new Error(message);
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
