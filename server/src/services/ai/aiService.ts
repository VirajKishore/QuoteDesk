import { z } from 'zod';

export const quoteDraftSchema = z.object({
  language: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  lineItems: z.array(
    z.object({
      serviceId: z.string().trim().min(1),
      quantity: z.number().int().min(1).max(100),
    }),
  ),
  replyMessage: z.string().trim().min(1),
});

export type QuoteDraft = z.infer<typeof quoteDraftSchema>;

export interface AiServiceCatalogItem {
  _id: string | { toString(): string };
  name: string;
  unit: string;
}

export interface DraftQuoteInput {
  message: string;
  services: AiServiceCatalogItem[];
}

export interface AiService {
  readonly model: string;
  readonly promptVersion: string;
  draftQuote(input: DraftQuoteInput): Promise<QuoteDraft>;
}
