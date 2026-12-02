import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ApiError } from './api-error.js';
import { logger } from '../infrastructure/logging/logger.js';

export const notFoundHandler: RequestHandler = (_request, _response, next) => {
  next(new ApiError(404, 'NOT_FOUND', 'Ressource introuvable.'));
};

const isMalformedJsonError = (error: unknown): boolean =>
  error instanceof SyntaxError &&
  typeof error === 'object' &&
  error !== null &&
  'type' in error &&
  error.type === 'entity.parse.failed';

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  const apiError =
    error instanceof ApiError
      ? error
      : isMalformedJsonError(error)
        ? new ApiError(400, 'INVALID_JSON', 'Le corps JSON est invalide.')
        : new ApiError(500, 'INTERNAL_ERROR', 'Une erreur interne est survenue.');

  logger.error('Échec du traitement HTTP.', {
    code: apiError.code,
    statusCode: apiError.statusCode,
    errorName: error instanceof Error ? error.name : 'UnknownError',
  });

  response.status(apiError.statusCode).json({
    error: {
      code: apiError.code,
      message: apiError.message,
    },
  });
};
