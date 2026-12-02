import { logger } from '../../infrastructure/logging/logger.js';

export interface SmsProvider {
  sendOtp(telephone: string, code: string): Promise<void>;
}

export class ConsoleSmsProvider implements SmsProvider {
  constructor(private readonly nodeEnv: string) {}

  async sendOtp(telephone: string, code: string): Promise<void> {
    if (this.nodeEnv !== 'development') {
      throw new Error('Aucun fournisseur SMS réel n’est configuré.');
    }

    logger.info('OTP de développement (ne pas utiliser en production).', {
      telephone,
      code,
    });
  }
}
