import { config as loadEnvironment } from 'dotenv';
import { fileURLToPath } from 'node:url';
import type { UserRole } from '@latshop/shared';
import { parseAppConfig } from '../config/app-config.js';
import { connectMongo, disconnectMongo } from '../infrastructure/database/connect-mongo.js';
import { logger } from '../infrastructure/logging/logger.js';
import { MongoAuthStore } from '../modules/auth/mongo-auth-store.js';
import { normalizeCameroonPhone } from '../modules/auth/phone-number.js';

loadEnvironment({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

const bootstrapAdministrator = async (): Promise<void> => {
  const appConfig = parseAppConfig(process.env);
  const telephoneInput = process.argv[2];
  if (!telephoneInput) {
    throw new Error('Usage : npm run auth:bootstrap-admin -- +237XXXXXXXXX');
  }

  await connectMongo(appConfig.mongoUri);
  try {
    const store = new MongoAuthStore();
    const user = await store.findOrCreateUser(normalizeCameroonPhone(telephoneInput));
    const roles = [...new Set([...user.roles, 'ADMINISTRATEUR' as const])] as UserRole[];
    await store.updateRoles(user.id, roles);
    logger.info('Compte administrateur initialisé.', { userId: user.id });
  } finally {
    await disconnectMongo();
  }
};

bootstrapAdministrator().catch((error: unknown) => {
  logger.error('Impossible d’initialiser le compte administrateur.', {
    errorName: error instanceof Error ? error.name : 'UnknownError',
  });
  process.exitCode = 1;
});
