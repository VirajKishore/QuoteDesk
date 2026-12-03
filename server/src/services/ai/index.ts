import type { AiService } from './aiService.js';
import { FakeAiService } from './fakeAiService.js';
import { GeminiAiService } from './geminiAiService.js';

export function createAiService(): AiService {
  const model = process.env.AI_MODEL?.trim() || 'gemini-4-hydrogen';
  if (model === 'fake') {
    return new FakeAiService();
  }

  return new GeminiAiService({
    model,
    apiKey: process.env.GEMINI_API_KEY,
  });
}

export { FakeAiService } from './fakeAiService.js';
export { GeminiAiService } from './geminiAiService.js';
export {
  quoteDraftSchema,
  type AiService,
  type QuoteDraft,
} from './aiService.js';
export { PROMPT_VERSION } from './quotePrompt.js';
