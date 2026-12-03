import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LeadDetailPage } from './pages/LeadDetailPage.tsx';

const MOCK_LEAD = {
  _id: 'lead-1',
  name: 'Alice Johnson',
  email: 'alice@example.com',
  message: 'Need a standard cleaning for my apartment.',
  status: 'new',
  createdAt: '2026-12-03T12:00:00Z',
};

const MOCK_SERVICES = [
  {
    _id: 'svc-1',
    name: 'Standard Home Cleaning',
    unitPriceCents: 12000,
    unit: 'visit',
  },
  {
    _id: 'svc-2',
    name: 'Deep Kitchen Clean',
    unitPriceCents: 8500,
    unit: 'visit',
  },
];

function renderLeadPage() {
  return render(
    <MemoryRouter initialEntries={['/leads/lead-1']}>
      <Routes>
        <Route path="/leads/:id" element={<LeadDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('LeadDetailPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('updates preview total when quantity changes and sends only serviceId and quantity on approve', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input, init) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url === '/api/leads/lead-1' && (!init || init.method === 'GET')) {
          return new Response(
            JSON.stringify({ lead: MOCK_LEAD, estimates: [] }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url === '/api/services') {
          return new Response(JSON.stringify({ services: MOCK_SERVICES }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (url === '/api/leads/lead-1/ai-draft') {
          return new Response(
            JSON.stringify({
              draft: {
                language: 'en',
                summary: 'Standard cleaning requested.',
                lineItems: [{ serviceId: 'svc-1', quantity: 1 }],
                replyMessage: 'Here is your draft quote.',
              },
              totals: {
                lineItems: [
                  {
                    serviceId: 'svc-1',
                    name: 'Standard Home Cleaning',
                    quantity: 1,
                    unitPriceCents: 12000,
                    lineTotalCents: 12000,
                  },
                ],
                totalCents: 12000,
              },
              model: 'fake',
              promptVersion: 'v1',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (url === '/api/leads/lead-1/estimates') {
          return new Response(
            JSON.stringify({
              estimate: {
                _id: 'est-1',
                leadId: 'lead-1',
                lineItems: [
                  {
                    serviceId: 'svc-1',
                    name: 'Standard Home Cleaning',
                    quantity: 3,
                    unitPriceCents: 12000,
                    lineTotalCents: 36000,
                  },
                ],
                totalCents: 36000,
                replyMessage: 'Here is your draft quote.',
                aiDraft: { model: 'fake', promptVersion: 'v1' },
                createdAt: '2026-12-03T12:10:00Z',
              },
            }),
            { status: 201, headers: { 'Content-Type': 'application/json' } },
          );
        }
        throw new Error(`Unexpected fetch: ${url}`);
      });

    renderLeadPage();

    const draftButton = await screen.findByRole('button', {
      name: /draft quote with ai/i,
    });
    fireEvent.click(draftButton);

    expect(await screen.findByText('Total: $120.00')).toBeInTheDocument();

    const qtyInput = screen.getByLabelText(
      /quantity for standard home cleaning/i,
    );
    fireEvent.change(qtyInput, { target: { value: '3' } });

    expect(screen.getByText('Total: $360.00')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /approve estimate/i }));

    await waitFor(() => {
      expect(screen.getByText('Quoted')).toBeInTheDocument();
    });

    const estimateCall = fetchSpy.mock.calls.find(
      ([url]) => url === '/api/leads/lead-1/estimates',
    );
    expect(estimateCall).toBeDefined();
    const sentBody = JSON.parse(
      (estimateCall?.[1]?.body as string) ?? '{}',
    ) as {
      lineItems: Array<Record<string, unknown>>;
      totalCents?: number;
    };

    expect(sentBody.totalCents).toBeUndefined();
    expect(sentBody.lineItems).toEqual([{ serviceId: 'svc-1', quantity: 3 }]);
  });

  it('shows AI unavailable message and manual Add service option on 503', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/leads/lead-1') {
        return new Response(
          JSON.stringify({ lead: MOCK_LEAD, estimates: [] }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url === '/api/services') {
        return new Response(JSON.stringify({ services: MOCK_SERVICES }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url === '/api/leads/lead-1/ai-draft') {
        return new Response(
          JSON.stringify({
            error: {
              code: 'AI_UNAVAILABLE',
              message: 'AI quote service is currently unavailable',
            },
          }),
          { status: 503, headers: { 'Content-Type': 'application/json' } },
        );
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    renderLeadPage();

    const draftButton = await screen.findByRole('button', {
      name: /draft quote with ai/i,
    });
    fireEvent.click(draftButton);

    expect(
      await screen.findByText(/ai is unavailable right now/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/add service/i)).toBeInTheDocument();
  });
});
