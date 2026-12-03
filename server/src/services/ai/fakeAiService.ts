import type {
  AiService,
  DraftQuoteInput,
  QuoteDraft,
} from './aiService.js';
import { PROMPT_VERSION } from './quotePrompt.js';

export class FakeAiService implements AiService {
  readonly model = 'fake';
  readonly promptVersion = PROMPT_VERSION;

  async draftQuote(input: DraftQuoteInput): Promise<QuoteDraft> {
    const firstService = input.services[0];
    return {
      language: 'en',
      summary: 'Cleaning quote draft based on customer request.',
      lineItems: firstService
        ? [{ serviceId: firstService._id.toString(), quantity: 1 }]
        : [],
      replyMessage:
        'Thank you for reaching out! Here is a draft quote for your cleaning request.',
    };
  }
}
