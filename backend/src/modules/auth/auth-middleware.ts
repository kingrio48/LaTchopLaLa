import type { RequestHandler } from 'express';
import { ApiError } from '../../http/api-error.js';
import type { AuthStore } from './auth-store.js';
import type { AuthenticatedRequestData } from './auth-types.js';
import type { TokenService } from './token-service.js';
import type { UserRole } from '@latshop/shared';

export const requireAuthentication = (
  store: AuthStore,
  tokenService: TokenService,
): RequestHandler =>
  async (request, _response, next) => {
    const authorization = request.header('authorization');
    const bearerToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!bearerToken) {
      next(new ApiError(401, 'AUTHENTICATION_REQUIRED', 'Connexion requise.'));
      return;
    }

    let userId: string;
    try {
      userId = await tokenService.verify(bearerToken);
    } catch {
      next(new ApiError(401, 'INVALID_TOKEN', 'La session a expiré ou est invalide.'));
      return;
    }

    const user = await store.findUserById(userId);
    if (!user || !user.actif) {
      next(new ApiError(401, 'INVALID_TOKEN', 'La session a expiré ou est invalide.'));
      return;
    }

    const authContext: AuthenticatedRequestData = {
      userId: user.id,
      telephone: user.telephone,
      roles: user.roles,
    };
    request.authContext = authContext;
    next();
  };

export const requireRoles = (...allowedRoles: UserRole[]): RequestHandler =>
  (request, _response, next) => {
    if (!request.authContext?.roles.some((role) => allowedRoles.includes(role))) {
      next(new ApiError(403, 'FORBIDDEN', 'Ton compte ne permet pas cette action.'));
      return;
    }

    next();
  };
