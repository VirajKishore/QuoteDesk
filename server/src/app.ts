import express, { type Express } from 'express';
import { pinoHttp } from 'pino-http';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createLeadsRouter } from './routes/leads.js';
import { servicesRouter } from './routes/services.js';
import type { AiService } from './services/ai/index.js';

export interface CreateAppOptions {
  aiService?: AiService;
  registerExtraRoutes?: (app: Express) => void;
}

export function createApp(
  optionsOrRegister?: CreateAppOptions | ((app: Express) => void),
): Express {
  const options: CreateAppOptions =
    typeof optionsOrRegister === 'function'
      ? { registerExtraRoutes: optionsOrRegister }
      : (optionsOrRegister ?? {});

  const app = express();

  app.use(
    pinoHttp({
      level: process.env.NODE_ENV === 'test' ? 'silent' : 'info',
    }),
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/services', servicesRouter);
  app.use('/api/leads', createLeadsRouter(options.aiService));

  options.registerExtraRoutes?.(app);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
