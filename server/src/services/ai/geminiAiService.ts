import { GoogleGenAI } from '@google/genai';
import { AppError } from '../../middleware/errorHandler.js';
import {
  quoteDraftSchema,
  type AiService,
  type DraftQuoteInput,
  type QuoteDraft,
} from './aiService.js';
import {
  PROMPT_VERSION,
  QUOTE_SYSTEM_INSTRUCTION,
  buildQuotePrompt,
} from './quotePrompt.js';

const REQUEST_TIMEOUT_MS = 15_000;
const MAX_ATTEMPTS = 2;

export interface GenAiClient {
  models: {
    generateContent(params: {
      model: string;
      contents: string;
      config?: {
        systemInstruction?: string;
        responseMimeType?: string;
        abortSignal?: AbortSignal;
      };
    }): Promise<{ text?: string | undefined }>;
  };
}

export interface GeminiAiServiceOptions {
  model: string;
  apiKey?: string;
  client?: GenAiClient;
  timeoutMs?: number;
}

export class GeminiAiService implements AiService {
  readonly model: string;
  readonly promptVersion = PROMPT_VERSION;
  private readonly client: GenAiClient;
  private readonly timeoutMs: number;

  constructor(options: GeminiAiServiceOptions) {
    this.model = options.model;
    this.timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
    this.client =
      options.client ??
      new GoogleGenAI(options.apiKey ? { apiKey: options.apiKey } : {});
  }

  async draftQuote(input: DraftQuoteInput): Promise<QuoteDraft> {
    const prompt = buildQuotePrompt(input.message, input.services);

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        const text = await this.callWithTimeout(prompt);
        if (!text) {
          throw new Error('Empty response from AI model');
        }
        const parsed: unknown = JSON.parse(text);
        return quoteDraftSchema.parse(parsed);
      } catch {
        if (attempt === MAX_ATTEMPTS) {
          throw new AppError(
            'AI_UNAVAILABLE',
            'AI quote service is currently unavailable',
            503,
          );
        }
      }
    }

    throw new AppError(
      'AI_UNAVAILABLE',
      'AI quote service is currently unavailable',
      503,
    );
  }

  private async callWithTimeout(prompt: string): Promise<string | undefined> {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const timeoutPromise = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error('AI request timed out'));
      }, this.timeoutMs);
    });

    try {
      const response = await Promise.race([
        this.client.models.generateContent({
          model: this.model,
          contents: prompt,
          config: {
            systemInstruction: QUOTE_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            abortSignal: controller.signal,
          },
        }),
        timeoutPromise,
      ]);
      return response.text;
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }
  }
}
