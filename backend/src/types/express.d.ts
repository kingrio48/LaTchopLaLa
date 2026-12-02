import type { AuthenticatedRequestData } from '../modules/auth/auth-types.js';

declare global {
  namespace Express {
    interface Request {
      authContext?: AuthenticatedRequestData;
    }
  }
}

export {};
