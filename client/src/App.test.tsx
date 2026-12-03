import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App.tsx';

describe('QuoteDesk client pages', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows validation errors on /request for invalid email and short message', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    render(
      <MemoryRouter initialEntries={['/request']}>
        <App />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: 'Jane Doe' },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'bad-email' },
    });
    fireEvent.change(screen.getByLabelText(/message/i), {
      target: { value: 'Too short' },
    });
    fireEvent.click(screen.getByRole('button', { name: /submit request/i }));

    expect(
      screen.getByText(/please enter a valid email address/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/message must be at least 10 characters/i),
    ).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('shows thank-you message after a successful /request submit', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          lead: {
            _id: 'lead-1',
            name: 'Jane Doe',
            email: 'jane@example.com',
            message: 'Need a standard cleaning for a 2-bedroom apartment.',
            status: 'new',
            createdAt: '2026-12-03T12:00:00Z',
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(
      <MemoryRouter initialEntries={['/request']}>
        <App />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: 'Jane Doe' },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'jane@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/message/i), {
      target: { value: 'Need a standard cleaning for a 2-bedroom apartment.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /submit request/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/thank you! your request has been received/i),
      ).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/leads',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('shows leads in the Inbox from a mocked response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          leads: [
            {
              _id: 'lead-1',
              name: 'Carlos Ruiz',
              email: 'carlos@example.com',
              message: 'Necesito limpieza profunda para mi casa.',
              status: 'new',
              createdAt: '2026-12-03T12:00:00Z',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Carlos Ruiz')).toBeInTheDocument();
    expect(screen.getByText('carlos@example.com')).toBeInTheDocument();
    expect(
      screen.getByText('Necesito limpieza profunda para mi casa.'),
    ).toBeInTheDocument();
  });
});
