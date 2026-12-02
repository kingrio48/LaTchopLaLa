import cors from 'cors';
import express from 'express';
import type { Express, RequestHandler, Router } from 'express';
import { ApiError } from './http/api-error.js';
import { errorHandler, notFoundHandler } from './http/error-middleware.js';
import { logger } from './infrastructure/logging/logger.js';

interface AppDependencies {
  isDatabaseConnected: () => boolean;
  corsOrigins?: string[];
  requestLogger?: RequestHandler;
  apiRouter?: Router;
}

const requestLogger: RequestHandler = (request, response, next) => {
  const startedAt = Date.now();
  response.on('finish', () => {
    logger.info('Requête HTTP traitée.', {
      method: request.method,
      path: request.path,
      statusCode: response.statusCode,
      durationMs: Date.now() - startedAt,
    });
  });
  next();
};

export const createApp = ({
  isDatabaseConnected,
  corsOrigins = ['http://localhost:5173'],
  requestLogger: logRequest = requestLogger,
  apiRouter,
}: AppDependencies): Express => {
  const app = express();

  app.use(cors({ origin: corsOrigins }));
  app.use(express.json({ limit: '64kb' }));
  app.use(logRequest);

  app.get('/api/v1/health/live', (_request, response) => {
    response.status(200).json({ status: 'ok' });
  });

  app.get('/api/v1/health/ready', (_request, response, next) => {
    if (!isDatabaseConnected()) {
      next(new ApiError(503, 'DATABASE_UNAVAILABLE', 'Base de données indisponible.'));
      return;
    }

    response.status(200).json({ status: 'ready' });
  });

  if (apiRouter) app.use('/api/v1', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
