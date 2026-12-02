import { z } from 'zod';

const appConfigSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z
    .string()
    .min(1, 'MONGODB_URI est obligatoire.')
    .refine(
      (value) => value.startsWith('mongodb://') || value.startsWith('mongodb+srv://'),
      'MONGODB_URI doit être une URI MongoDB valide.',
    ),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET doit contenir au moins 32 caractères.'),
  OTP_PEPPER: z.string().min(32, 'OTP_PEPPER doit contenir au moins 32 caractères.'),
  OTP_TTL_SECONDS: z.coerce.number().int().min(60).max(900).default(300),
  OTP_MAX_ATTEMPTS: z.coerce.number().int().min(3).max(10).default(5),
  OTP_LOCK_SECONDS: z.coerce.number().int().min(60).max(86400).default(900),
  JWT_TTL_SECONDS: z.coerce.number().int().min(60).max(86400).default(900),
});

export interface AppConfig {
  port: number;
  nodeEnv: 'development' | 'test' | 'production';
  mongoUri: string;
  corsOrigins: string[];
  jwtSecret: string;
  otpPepper: string;
  otpTtlSeconds: number;
  otpMaxAttempts: number;
  otpLockSeconds: number;
  jwtTtlSeconds: number;
}

export const parseAppConfig = (environment: NodeJS.ProcessEnv): AppConfig => {
  const parsed = appConfigSchema.safeParse(environment);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Configuration invalide : ${details}`);
  }

  return {
    port: parsed.data.PORT,
    nodeEnv: parsed.data.NODE_ENV,
    mongoUri: parsed.data.MONGODB_URI,
    corsOrigins: parsed.data.CORS_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    jwtSecret: parsed.data.JWT_SECRET,
    otpPepper: parsed.data.OTP_PEPPER,
    otpTtlSeconds: parsed.data.OTP_TTL_SECONDS,
    otpMaxAttempts: parsed.data.OTP_MAX_ATTEMPTS,
    otpLockSeconds: parsed.data.OTP_LOCK_SECONDS,
    jwtTtlSeconds: parsed.data.JWT_TTL_SECONDS,
  };
};
