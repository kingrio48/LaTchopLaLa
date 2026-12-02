import { rateLimit } from 'express-rate-limit';
import { Router } from 'express';
import { z } from 'zod';
import { USER_ROLES } from '@latshop/shared';
import { ApiError } from '../../http/api-error.js';
import type { AuthService } from './auth-service.js';
import { requireAuthentication, requireRoles } from './auth-middleware.js';
import type { AuthStore } from './auth-store.js';
import type { AuthUser } from './auth-types.js';
import type { TokenService } from './token-service.js';

const requestOtpSchema = z.object({
  telephone: z.string().trim().min(1).max(32),
});

const verifyOtpSchema = requestOtpSchema.extend({
  code: z.string().regex(/^\d{6}$/),
});

const updateRolesSchema = z.object({
  roles: z
    .array(z.enum(USER_ROLES))
    .min(1)
    .refine((roles) => new Set(roles).size === roles.length),
});

const parseRequest = <T>(schema: z.ZodType<T>, input: unknown): T => {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new ApiError(400, 'INVALID_REQUEST', 'Les données envoyées sont invalides.');
  }
  return result.data;
};

const toPublicUser = (user: AuthUser): Omit<AuthUser, 'actif'> => ({
  id: user.id,
  telephone: user.telephone,
  ...(user.nom ? { nom: user.nom } : {}),
  roles: user.roles,
  dateCreation: user.dateCreation,
});

const createOtpRequestLimiter = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 3,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_request, response) => {
      response.status(429).json({
        error: {
          code: 'OTP_RATE_LIMITED',
          message: 'Trop de demandes de code. Réessaie dans quelques minutes.',
        },
      });
    },
  });

const createOtpVerifyLimiter = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_request, response) => {
      response.status(429).json({
        error: {
          code: 'OTP_VERIFY_RATE_LIMITED',
          message: 'Trop de tentatives. Réessaie dans quelques minutes.',
        },
      });
    },
  });

export interface AuthRouterDependencies {
  authService: AuthService;
  store: AuthStore;
  tokenService: TokenService;
}

export const createAuthRouter = ({
  authService,
  store,
  tokenService,
}: AuthRouterDependencies): Router => {
  const router = Router();
  const authenticate = requireAuthentication(store, tokenService);

  router.post('/auth/otp/request', createOtpRequestLimiter(), async (request, response) => {
    const body = parseRequest(requestOtpSchema, request.body);
    const result = await authService.requestOtp(body.telephone);
    response.status(202).json(result);
  });

  router.post('/auth/otp/verify', createOtpVerifyLimiter(), async (request, response) => {
    const body = parseRequest(verifyOtpSchema, request.body);
    const session = await authService.verifyOtp(body.telephone, body.code);
    response.status(200).json({ token: session.token, user: toPublicUser(session.user) });
  });

  router.get('/auth/me', authenticate, async (request, response) => {
    const userId = request.authContext?.userId;
    if (!userId) throw new ApiError(401, 'AUTHENTICATION_REQUIRED', 'Connexion requise.');

    const user = await store.findUserById(userId);
    if (!user || !user.actif) {
      throw new ApiError(401, 'INVALID_TOKEN', 'La session a expiré ou est invalide.');
    }
    response.status(200).json({ user: toPublicUser(user) });
  });

  router.patch(
    '/users/:userId/roles',
    authenticate,
    requireRoles('ADMINISTRATEUR'),
    async (request, response) => {
      const { roles } = parseRequest(updateRolesSchema, request.body);
      const userId = request.params.userId;
      if (typeof userId !== 'string' || !/^\d+$/.test(userId)) {
        throw new ApiError(400, 'INVALID_USER_ID', 'Identifiant utilisateur invalide.');
      }

      const user = await store.updateRoles(userId, roles);
      if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'Utilisateur introuvable.');
      response.status(200).json({ user: toPublicUser(user) });
    },
  );

  return router;
};
