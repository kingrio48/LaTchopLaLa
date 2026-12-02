import { config as loadEnvironment } from 'dotenv';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { parseAppConfig } from './config/app-config.js';
import { createAuthRouter } from './modules/auth/auth-router.js';
import { createAuthService } from './modules/auth/auth-service.js';
import { MongoAuthStore } from './modules/auth/mongo-auth-store.js';
import { ConsoleSmsProvider } from './modules/auth/sms-provider.js';
import { createTokenService } from './modules/auth/token-service.js';
import {
  connectMongo,
  disconnectMongo,
  isMongoConnected,
} from './infrastructure/database/connect-mongo.js';
import { logger } from './infrastructure/logging/logger.js';

loadEnvironment({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const startServer = async (): Promise<void> => {
  const appConfig = parseAppConfig(process.env);
  await connectMongo(appConfig.mongoUri);

  const authStore = new MongoAuthStore();
  const tokenService = createTokenService(appConfig.jwtSecret, appConfig.jwtTtlSeconds);
  const authService = createAuthService({
    store: authStore,
    smsProvider: new ConsoleSmsProvider(appConfig.nodeEnv),
    tokenService,
    otpPepper: appConfig.otpPepper,
    otpTtlSeconds: appConfig.otpTtlSeconds,
    maxAttempts: appConfig.otpMaxAttempts,
    lockDurationSeconds: appConfig.otpLockSeconds,
  });

  const app = createApp({
    isDatabaseConnected: isMongoConnected,
    corsOrigins: appConfig.corsOrigins,
    apiRouter: createAuthRouter({ authService, store: authStore, tokenService }),
  });
  const server = app.listen(appConfig.port, () => {
    logger.info('API démarrée.', { port: appConfig.port });
  });

  const shutdown = (signal: string): void => {
    logger.info('Arrêt de l’API demandé.', { signal });
    server.close(() => {
      void disconnectMongo().finally(() => process.exit(0));
    });
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
};

startServer().catch((error: unknown) => {
  logger.error('Impossible de démarrer l’API.', {
    errorName: error instanceof Error ? error.name : 'UnknownError',
  });
  process.exitCode = 1;
});
