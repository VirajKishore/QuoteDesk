import express, { type Express } from 'express';
import { pinoHttp } from 'pino-http';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { leadsRouter } from './routes/leads.js';
import { servicesRouter } from './routes/services.js';

export function createApp(
  registerExtraRoutes?: (app: Express) => void,
): Express {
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
  app.use('/api/leads', leadsRouter);

  registerExtraRoutes?.(app);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
